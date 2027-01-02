import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentGround,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISceneReader } from "./ISceneReader";
import { ridingPathId } from "./ridingPathId";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const UP_NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const EMPTY_DELTAS: Readonly<Record<string, IAutoMovieRigidTransform>> =
  Object.freeze({});

const EMPTY_FRAME_MAP: ReadonlyMap<string, IAutoMovieRigidTransform> =
  new Map();

interface IRidingPlaceBinding {
  readonly id: string;
  readonly path: readonly [string, ...string[]];
  readonly node: AutoMovieGeometryEnvironment.IRidingPlaceNode;
  readonly carrierKey: string;
  readonly restWorld: IAutoMovieRigidTransform;
  readonly restWorldInverse: IAutoMovieRigidTransform;
  readonly restCarrierWorld: IAutoMovieRigidTransform;
  readonly restPortFrame: IAutoMovieRigidTransform | null;
  readonly restLocalCarrierInParent: IAutoMovieRigidTransform;
  readonly placementEntries: readonly {
    readonly index: number;
    readonly id: string;
    readonly pathKey: string;
  }[];
  readonly spaceIndices: readonly number[];
  readonly carriers: readonly prepareRidingPlaces.ICarrier[];
}

function toRigidFrame(t: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: t.translation, rotation: t.rotation };
}

function isIdentityFrame(f: IAutoMovieRigidTransform): boolean {
  return (
    f.position.x === 0 &&
    f.position.y === 0 &&
    f.position.z === 0 &&
    f.rotation.x === 0 &&
    f.rotation.y === 0 &&
    f.rotation.z === 0 &&
    (f.rotation.w === 1 || f.rotation.w === -1)
  );
}

function sameFrame(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  if (
    a.position.x !== b.position.x ||
    a.position.y !== b.position.y ||
    a.position.z !== b.position.z
  ) {
    return false;
  }
  return (
    (a.rotation.x === b.rotation.x &&
      a.rotation.y === b.rotation.y &&
      a.rotation.z === b.rotation.z &&
      a.rotation.w === b.rotation.w) ||
    (a.rotation.x === -b.rotation.x &&
      a.rotation.y === -b.rotation.y &&
      a.rotation.z === -b.rotation.z &&
      a.rotation.w === -b.rotation.w)
  );
}

/**
 * Prepare moving riding-place bindings (#8811) once per shot by consuming
 * Geometry's `AutoMovieGeometryModel.resolvePartSpace` compiled `ridingPlaces`
 * (topological parent-before-child order, validated ports and port-folded
 * `restOffset`) and indexing rest placements/spaces once per shot.
 *
 * Keeps one rest display for the layout across all instants and composes at
 * most one rigid frame per riding link per instant in topological order (either
 * absolute carrier override for an independently staged carrier or parent
 * world composition for a passively riding child — never double-composing).
 * Shares one posed table (`IPosedTable`) across placements, anchors, routes,
 * ground queries, lights and flames with zero global caches. Excludes both
 * unconditionally replaced occurrences (`replacedPaths`) and timed live
 * replacements currently present in `moved` so Kinematics poses are never
 * double-transformed.
 */
export function prepareRidingPlaces(
  decl: IAutoMovieEnvironmentDeclaration,
  stage: IAutoMovieCompiledEnvironment,
  replacedPaths: readonly (readonly string[])[] = [],
  bind?: (stage: IAutoMovieCompiledEnvironment) => IAutoMovieCompilerEnvironment.IRidingReader | null,
): prepareRidingPlaces.IPrepared | null {
  if (decl.space === undefined) return null;

  // Quick structural check: skip resolvePartSpace completely when no child space declares `ride`.
  const hasRide = (
    space: NonNullable<IAutoMovieEnvironmentDeclaration["space"]>,
  ): boolean => {
    for (const child of space.children ?? []) {
      if (child.ride !== undefined) return true;
      if (hasRide(child.space)) return true;
      if ("repeat" in child && child.repeat?.byKey !== undefined) {
        for (const override of Object.values(child.repeat.byKey)) {
          if (override.space !== undefined && hasRide(override.space))
            return true;
        }
      }
    }
    return false;
  };
  if (!hasRide(decl.space)) return null;

  const reader = bind?.(stage);
  if (reader === null) return null;
  // A custom stage may supply only inline declarations, without a session.
  const resolvedSpace = reader ? undefined : AutoMovieGeometryModel.resolvePartSpace({
    space: decl.space,
    mass: "omit",
    replacedPaths,
  });
  const findings: string[] = [];
  if (resolvedSpace && !resolvedSpace.success) {
    for (const err of resolvedSpace.errors) findings.push(err.reason);
  }
  const compiled = resolvedSpace?.value;
  const compiledRides = reader?.bindings ?? compiled?.ridingPlaces ?? [];
  if (compiledRides.length === 0) {
    if (findings.length === 0) return null;
    const emptyTable = createRestTable(
      EMPTY_FRAME_MAP,
      (): string | null => null,
    );
    return {
      findings,
      ridingCount: 0,
      ownsAnchor: (): boolean => false,
      carriersForPath: (): readonly prepareRidingPlaces.ICarrier[] => [],
      poseTableAt: (): prepareRidingPlaces.IPosedTable => emptyTable,
      deltasAt: (): null => null,
      poseAt: (_moved, baseStage) => ({
        stage: baseStage,
        table: emptyTable,
        deltas: null,
        placementDeltas: EMPTY_DELTAS,
      }),
      transformAnchor: (_path, restFrame) => restFrame,
    };
  }

  const envFrame: IAutoMovieRigidTransform | null =
    decl.frame !== undefined && !isIdentityFrame(decl.frame)
      ? decl.frame
      : null;
  const toEnvWorld =
    envFrame !== null
      ? AutoMovieGeometryRigidTransform.prepareCompose(envFrame)
      : null;

  // Exact rest carrier world frame from Geometry's validated occurrences and ports:
  // when `ride.port !== null`, Geometry folded `portSpec.restFrame` into `carrierWorld`
  // before computing `ride.restOffset`, so a stationary translated/rotated port yields
  // zero shift at rest.
  const occurrenceByKey = new Map(
    compiled?.occurrences.map((occ) => [JSON.stringify(occ.path), occ] as const),
  );
  const replacedKeys: Set<string> = new Set(
    replacedPaths.map((p) => JSON.stringify(p)),
  );
  const nodes: AutoMovieGeometryEnvironment.IRidingPlaceNode[] = [];
  const restCarrierWorldById: Map<string, IAutoMovieRigidTransform> = new Map();
  const restPortFrameById: Map<string, IAutoMovieRigidTransform | null> =
    new Map();
  const ridePathById: Map<string, readonly [string, ...string[]]> = new Map();

  for (const ride of compiledRides) {
    const id: string = ridingPathId(ride.path);
    const parentId: string | null =
      ride.parentPath !== null ? ridingPathId(ride.parentPath) : null;
    const carrierKey: string = JSON.stringify(ride.part);
    const occ = occurrenceByKey.get(carrierKey);
    const rawRoot: IAutoMovieRigidTransform =
      "carrier" in ride ? ride.carrier :
        occ !== undefined ? toRigidFrame(occ.worldFrame) : IDENTITY_FRAME;
    const carrierRoot: IAutoMovieRigidTransform =
      toEnvWorld !== null ? toEnvWorld(rawRoot) : rawRoot;
    let carrierWorld: IAutoMovieRigidTransform = carrierRoot;
    let restPortFrame: IAutoMovieRigidTransform | null =
      "portFrame" in ride ? ride.portFrame : null;
    if (occ !== undefined && ride.port !== null) {
      const portSpec = Object.hasOwn(occ.compiled.ports, ride.port)
        ? occ.compiled.ports[ride.port]
        : undefined;
      if (portSpec !== undefined) {
        restPortFrame = toRigidFrame(portSpec.restFrame);
      }
    }
    if (restPortFrame)
      carrierWorld = AutoMovieGeometryRigidTransform.prepareCompose(carrierRoot)(restPortFrame);
    restCarrierWorldById.set(id, carrierWorld);
    restPortFrameById.set(id, restPortFrame);
    ridePathById.set(id, ride.path);
    nodes.push({
      id,
      parent: parentId,
      part: ride.part,
      port: ride.port,
      restOffset: ride.restOffset,
    });
  }

  const orderedIds: Set<string> = new Set(nodes.map((n) => n.id));
  function deepestRidingOwner(path: readonly string[]): string | null {
    for (let len: number = path.length; len >= 1; --len) {
      const candidate: string = ridingPathId(path.slice(0, len));
      if (orderedIds.has(candidate)) return candidate;
    }
    return null;
  }

  // Pre-index each rest placement and space once to its deepest owning riding place.
  // Skip placements unconditionally replaced by staged bodies (already carried in world space).
  const placementsByRide: Map<
    string,
    { readonly index: number; readonly id: string; readonly pathKey: string }[]
  > = new Map();
  for (let i: number = 0; i < stage.placements.length; ++i) {
    const placement = stage.placements[i]!;
    const pathKey: string = JSON.stringify(placement.path);
    if (replacedKeys.has(pathKey)) continue;
    const owner: string | null = deepestRidingOwner(placement.path);
    if (owner === null) continue;
    let bucket = placementsByRide.get(owner);
    if (bucket === undefined) {
      bucket = [];
      placementsByRide.set(owner, bucket);
    }
    bucket.push({ index: i, id: placement.id, pathKey });
  }

  const spacesByRide: Map<string, number[]> = new Map();
  for (let i: number = 0; i < stage.spaces.length; ++i) {
    const owner: string | null = deepestRidingOwner(stage.spaces[i]!.path);
    if (owner === null) continue;
    let bucket: number[] | undefined = spacesByRide.get(owner);
    if (bucket === undefined) {
      bucket = [];
      spacesByRide.set(owner, bucket);
    }
    bucket.push(i);
  }

  // Compute each riding place's exact absolute rest world frame and pre-composed
  // local carrier-in-parent invariant ONCE at shot preparation time.
  const bindings: IRidingPlaceBinding[] = [];
  const bindingById: Map<string, IRidingPlaceBinding> = new Map();
  const restWorlds: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const node of nodes) {
    const restCarrierWorld: IAutoMovieRigidTransform =
      restCarrierWorldById.get(node.id) ?? IDENTITY_FRAME;
    const restPortFrame: IAutoMovieRigidTransform | null =
      restPortFrameById.get(node.id) ?? null;
    const restWorld: IAutoMovieRigidTransform = !isIdentityFrame(
      node.restOffset,
    )
      ? AutoMovieGeometryRigidTransform.prepareCompose(restCarrierWorld)(
          node.restOffset,
        )
      : restCarrierWorld;
    const parentBinding: IRidingPlaceBinding | undefined =
      node.parent !== null ? bindingById.get(node.parent) : undefined;
    const restLocalCarrierInParent: IAutoMovieRigidTransform =
      parentBinding !== undefined
        ? AutoMovieGeometryRigidTransform.prepareCompose(
            parentBinding.restWorldInverse,
          )(restCarrierWorld)
        : restCarrierWorld;
    const binding: IRidingPlaceBinding = {
      id: node.id,
      path: ridePathById.get(node.id)!,
      node,
      carrierKey: node.part ? JSON.stringify(node.part) : "",
      restWorld,
      restWorldInverse: AutoMovieGeometryRigidTransform.inverse(restWorld),
      restCarrierWorld,
      restPortFrame,
      restLocalCarrierInParent,
      placementEntries: placementsByRide.get(node.id) ?? [],
      spaceIndices: spacesByRide.get(node.id) ?? [],
      carriers: [
        ...(node.part ? [{ part: node.part, port: node.port }] : []),
        ...(parentBinding?.carriers ?? []),
      ],
    };
    bindings.push(binding);
    bindingById.set(node.id, binding);
    restWorlds.set(node.id, restWorld);
  }

  const restTable: prepareRidingPlaces.IPosedTable = createRestTable(
    restWorlds,
    deepestRidingOwner,
  );

  function buildPosedTable(
    moved: readonly ISceneReader.IMoved[],
    current: IAutoMovieCompiledEnvironment = stage,
  ): {
    readonly table: prepareRidingPlaces.IPosedTable;
    readonly movedByKey: ReadonlyMap<string, ISceneReader.IMoved>;
  } {
    if (bindings.length === 0 || moved.length === 0) {
      return { table: restTable, movedByKey: new Map() };
    }
    const movedByKey: Map<string, ISceneReader.IMoved> = new Map();
    for (const item of moved) {
      movedByKey.set(JSON.stringify(item.placement.path), item);
    }

    // Read each staged carrier once at this instant and skip composition completely
    // when every riding carrier remains at its rest frame.
    let anyCarrierMoved: boolean = false;
    const instantCarrierWorld: Map<string, IAutoMovieRigidTransform> =
      new Map();
    for (const binding of bindings) {
      const m: ISceneReader.IMoved | undefined = movedByKey.get(
        binding.carrierKey,
      );
      if (m === undefined) continue;
      let frame: IAutoMovieRigidTransform;
      if (binding.node.port !== null) {
        const carried: IAutoMovieRigidTransform | null = m.carried({
          id: binding.node.port,
        });
        frame =
          carried !== null
            ? carried
            : binding.restPortFrame !== null
              ? AutoMovieGeometryRigidTransform.prepareCompose(m.root)(
                  binding.restPortFrame,
                )
              : m.root;
      } else {
        frame = m.root;
      }
      instantCarrierWorld.set(binding.id, frame);
      if (!sameFrame(frame, binding.restCarrierWorld)) {
        anyCarrierMoved = true;
      }
    }
    if (!anyCarrierMoved) {
      return { table: restTable, movedByKey };
    }

    // Delegate once per link to Geometry's shared `poseRidingPlaces` using the
    // absolute carrier override when staged and `restLocalCarrierInParent` when
    // passively riding (zero parent inversion, zero double composition).
    const worlds: ReadonlyMap<string, IAutoMovieRigidTransform> =
      AutoMovieGeometryEnvironment.poseRidingPlaces(
        nodes,
        (node): AutoMovieGeometryEnvironment.RidingPlaceCarrierFrame => {
          const absCarrier: IAutoMovieRigidTransform | undefined =
            instantCarrierWorld.get(node.id);
          if (absCarrier !== undefined) {
            return { frame: absCarrier, absolute: true };
          }
          return bindingById.get(node.id)!.restLocalCarrierInParent;
        },
      );

    const deltas: Map<string, IAutoMovieRigidTransform> = new Map();
    for (const binding of bindings) {
      if (!instantCarrierWorld.has(binding.id)) {
        const parentDelta: IAutoMovieRigidTransform | undefined =
          binding.node.parent !== null
            ? deltas.get(binding.node.parent)
            : undefined;
        if (parentDelta !== undefined) {
          deltas.set(binding.id, parentDelta);
        }
        continue;
      }
      const world: IAutoMovieRigidTransform | undefined = worlds.get(
        binding.id,
      );
      if (world === undefined || sameFrame(world, binding.restWorld)) continue;
      deltas.set(
        binding.id,
        AutoMovieGeometryRigidTransform.prepareCompose(world)(
          binding.restWorldInverse,
        ),
      );
    }

    if (deltas.size === 0) {
      return { table: restTable, movedByKey };
    }

    // Build placement delta map once, excluding live timed replacements currently in `moved`.
    const placementDeltas: Record<string, IAutoMovieRigidTransform> = Object.create(null);
    let available: Set<string> | undefined;
    for (const [rideId, delta] of deltas) {
      const binding: IRidingPlaceBinding = bindingById.get(rideId)!;
      for (const entry of binding.placementEntries) {
        if (movedByKey.has(entry.pathKey)) continue;
        if (current.placements[entry.index]?.id !== entry.id) {
          available ??= new Set(current.placements.map(({ id }) => id));
          if (!available.has(entry.id)) continue;
        }
        placementDeltas[entry.id] = delta;
      }
    }

    const table: prepareRidingPlaces.IPosedTable = createPosedTable(
      worlds,
      deltas,
      placementDeltas,
      deepestRidingOwner,
    );
    return { table, movedByKey };
  }

  return {
    findings,
    ridingCount: bindings.length,
    ownsAnchor(anchorPath: readonly string[]): boolean {
      return deepestRidingOwner(anchorPath) !== null;
    },
    carriersForPath(path): readonly prepareRidingPlaces.ICarrier[] {
      const owner: string | null = deepestRidingOwner(path);
      return owner === null ? [] : bindingById.get(owner)!.carriers;
    },
    poseTableAt(
      moved: readonly ISceneReader.IMoved[],
    ): prepareRidingPlaces.IPosedTable {
      return buildPosedTable(moved).table;
    },
    deltasAt(
      moved: readonly ISceneReader.IMoved[],
    ): ReadonlyMap<string, IAutoMovieRigidTransform> | null {
      return buildPosedTable(moved).table.deltas;
    },
    poseAt(
      moved: readonly ISceneReader.IMoved[],
      baseStage: IAutoMovieCompiledEnvironment | null,
    ): prepareRidingPlaces.IPosedInstant {
      if (baseStage === null || bindings.length === 0) {
        return {
          stage: baseStage,
          table: restTable,
          deltas: null,
          placementDeltas: EMPTY_DELTAS,
        };
      }
      const { table, movedByKey } = buildPosedTable(moved, baseStage);
      const deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null =
        table.deltas;
      if (deltas === null) {
        return {
          stage: baseStage,
          table,
          deltas: null,
          placementDeltas: EMPTY_DELTAS,
        };
      }
      if (reader) {
        const publication = reader.read(baseStage, (path) => {
          const key = JSON.stringify(path);
          return replacedKeys.has(key) || movedByKey.has(key) ? undefined : table.deltaForPath(path);
        });
        return {
          stage: publication.value ?? baseStage, table, deltas,
          placementDeltas: table.placementDeltas, publication,
        };
      }
      const nextPlacements: IAutoMovieEnvironment.IPlacement[] =
        baseStage.placements.slice();
      const nextSpaces: IAutoMovieEnvironment.ISpace[] =
        baseStage.spaces.slice();
      let remainingSpaces: Map<string, number> | undefined;
      let remaining: Map<string, number> | undefined;
      for (const [rideId, delta] of deltas) {
        const binding: IRidingPlaceBinding = bindingById.get(rideId)!;
        const applyDelta =
          AutoMovieGeometryRigidTransform.prepareCompose(delta);
        for (const entry of binding.placementEntries) {
          if (movedByKey.has(entry.pathKey)) continue;
          // A release can remove an earlier placement from the retained pose.
          let index: number | undefined = entry.index;
          if (nextPlacements[index]?.id !== entry.id) {
            remaining ??= new Map(nextPlacements.map(({ id }, i) => [id, i]));
            index = remaining.get(entry.id);
            if (index === undefined) continue;
          }
          const prev = nextPlacements[index]!;
          nextPlacements[index] = {
            ...prev,
            frame: applyDelta(prev.frame),
          };
        }
        for (const original of binding.spaceIndices) {
          const rest = stage.spaces[original]!;
          let index: number | undefined = original;
          const current = nextSpaces[index];
          if (current?.id !== rest.id || current.path.length !== rest.path.length ||
              current.path.some((part, i) => part !== rest.path[i])) {
            remainingSpaces ??= new Map(nextSpaces.map(({ id, path }, i) =>
              [JSON.stringify([id, path]), i] as const));
            index = remainingSpaces.get(JSON.stringify([rest.id, rest.path]));
            if (index === undefined) continue;
          }
          const prev = nextSpaces[index]!;
          nextSpaces[index] = {
            ...prev,
            frame: applyDelta(prev.frame ?? IDENTITY_FRAME),
          };
        }
      }
      return {
        stage: {
          ...baseStage,
          placements: nextPlacements,
          spaces: nextSpaces,
        },
        table,
        deltas,
        placementDeltas: table.placementDeltas,
      };
    },
    transformAnchor(
      anchorPath: readonly string[],
      restFrame: IAutoMovieRigidTransform,
      deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null,
    ): IAutoMovieRigidTransform {
      if (deltas === null || deltas.size === 0) return restFrame;
      const owner: string | null = deepestRidingOwner(anchorPath);
      if (owner === null) return restFrame;
      const delta: IAutoMovieRigidTransform | undefined = deltas.get(owner);
      if (delta === undefined) return restFrame;
      return AutoMovieGeometryRigidTransform.prepareCompose(delta)(restFrame);
    },
  };
}

function createRestTable(
  worlds: ReadonlyMap<string, IAutoMovieRigidTransform>,
  deepestRidingOwner: (path: readonly string[]) => string | null,
): prepareRidingPlaces.IPosedTable {
  void deepestRidingOwner;
  return {
    worlds,
    deltas: null,
    placementDeltas: EMPTY_DELTAS,
    deltaForPlacement: (): undefined => undefined,
    deltaForPath: (): undefined => undefined,
    transformFrame: (_path, restFrame) => restFrame,
    transformPoint: (_path, restPoint) => restPoint,
    sampleGround(_placePath, worldPoint, restGroundAt) {
      const g = restGroundAt(worldPoint);
      if (g === null) return null;
      return {
        height: g.height,
        normal: g.normal ?? UP_NORMAL,
        worldPosition: { x: worldPoint.x, y: g.height, z: worldPoint.z },
      };
    },
    portFrame: (_occurrenceId, restPortFrame) => restPortFrame,
  };
}

function createPosedTable(
  worlds: ReadonlyMap<string, IAutoMovieRigidTransform>,
  deltas: ReadonlyMap<string, IAutoMovieRigidTransform>,
  placementDeltas: Readonly<Record<string, IAutoMovieRigidTransform>>,
  deepestRidingOwner: (path: readonly string[]) => string | null,
): prepareRidingPlaces.IPosedTable {
  const inverseDeltaCache: Map<string, IAutoMovieRigidTransform> = new Map();

  function ownerDelta(
    path: readonly string[],
  ): { readonly owner: string; readonly delta: IAutoMovieRigidTransform } | null {
    const owner: string | null = deepestRidingOwner(path);
    if (owner === null) return null;
    const delta: IAutoMovieRigidTransform | undefined = deltas.get(owner);
    return delta === undefined ? null : { owner, delta };
  }

  return {
    worlds,
    deltas,
    placementDeltas,
    deltaForPlacement(placementId: string): IAutoMovieRigidTransform | undefined {
      return Object.hasOwn(placementDeltas, placementId)
        ? placementDeltas[placementId]
        : undefined;
    },
    deltaForPath(path: readonly string[]): IAutoMovieRigidTransform | undefined {
      return ownerDelta(path)?.delta;
    },
    transformFrame(
      path: readonly string[],
      restFrame: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform {
      const hit = ownerDelta(path);
      if (hit === null) return restFrame;
      return AutoMovieGeometryRigidTransform.prepareCompose(hit.delta)(restFrame);
    },
    transformPoint(
      path: readonly string[],
      restPoint: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const hit = ownerDelta(path);
      if (hit === null) return restPoint;
      return AutoMovieGeometryRigidTransform.preparePoint(hit.delta)(restPoint);
    },
    sampleGround(placePath, worldPoint, restGroundAt) {
      const hit = ownerDelta(placePath);
      if (hit === null) {
        const g = restGroundAt(worldPoint);
        if (g === null) return null;
        return {
          height: g.height,
          normal: g.normal ?? UP_NORMAL,
          worldPosition: { x: worldPoint.x, y: g.height, z: worldPoint.z },
        };
      }
      let invDelta: IAutoMovieRigidTransform | undefined = inverseDeltaCache.get(
        hit.owner,
      );
      if (invDelta === undefined) {
        invDelta = AutoMovieGeometryRigidTransform.inverse(hit.delta);
        inverseDeltaCache.set(hit.owner, invDelta);
      }
      const restQuery: IAutoMovieVector3 =
        AutoMovieGeometryRigidTransform.preparePoint(invDelta)(worldPoint);
      const g = restGroundAt(restQuery);
      if (g === null) return null;
      const restHit: IAutoMovieVector3 = {
        x: restQuery.x,
        y: g.height,
        z: restQuery.z,
      };
      const worldPosition: IAutoMovieVector3 =
        AutoMovieGeometryRigidTransform.preparePoint(hit.delta)(restHit);
      const normal: IAutoMovieVector3 =
        AutoMovieGeometryRigidTransform.prepareDirection(hit.delta)(
          g.normal ?? UP_NORMAL,
        );
      return {
        height: worldPosition.y,
        normal,
        worldPosition,
      };
    },
    portFrame(
      occurrenceId: string,
      restPortFrame: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform {
      const direct: IAutoMovieRigidTransform | undefined =
        deltas.get(occurrenceId);
      const delta: IAutoMovieRigidTransform | undefined =
        direct ?? ownerDelta(occurrenceId.split("/").map((name) =>
          name.replaceAll("%2F", "/").replaceAll("%25", "%"),
        ))?.delta;
      if (delta === undefined) return restPortFrame;
      return AutoMovieGeometryRigidTransform.prepareCompose(delta)(restPortFrame);
    },
  };
}

export namespace prepareRidingPlaces {
  /** Shared posed riding-place table reused across placements, anchors, routes, ground, lights and flames at one instant. */
  export interface IPosedTable {
    readonly worlds: ReadonlyMap<string, IAutoMovieRigidTransform>;
    readonly deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null;
    readonly placementDeltas: Readonly<Record<string, IAutoMovieRigidTransform>>;
    deltaForPlacement(placementId: string): IAutoMovieRigidTransform | undefined;
    deltaForPath(path: readonly string[]): IAutoMovieRigidTransform | undefined;
    transformFrame(
      path: readonly string[],
      restFrame: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform;
    transformPoint(
      path: readonly string[],
      restPoint: IAutoMovieVector3,
    ): IAutoMovieVector3;
    sampleGround(
      placePath: readonly string[],
      worldPoint: IAutoMovieVector3,
      restGroundAt: (
        restPoint: IAutoMovieVector3,
      ) => (Pick<IAutoMovieEnvironmentGround, "height"> & {
        readonly normal?: IAutoMovieVector3;
      }) | null,
    ): {
      readonly height: number;
      readonly normal: IAutoMovieVector3;
      readonly worldPosition: IAutoMovieVector3;
    } | null;
    portFrame(
      occurrenceId: string,
      restPortFrame: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform;
  }

  /** One posed riding-place instant reusing the single rest display. */
  export interface IPosedInstant {
    readonly publication?: ReturnType<IAutoMovieCompilerEnvironment["pose"]>;
    readonly stage: IAutoMovieCompiledEnvironment | null;
    readonly table: IPosedTable;
    readonly deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null;
    readonly placementDeltas: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /** What a riding place is declared to ride on. */
  export interface ICarrier {
    /** Path of the placement, on whose own body the place rides while it has one. */
    readonly part: readonly [string, ...string[]];

    /** Port of the part that holds the place, or null for its root. */
    readonly port: string | null;
  }

  /** Prepared shot-lifetime riding-place handle. */
  export interface IPrepared {
    readonly findings: readonly string[];
    readonly ridingCount: number;
    ownsAnchor(anchorPath: readonly string[]): boolean;

    /**
     * What can carry a path, from its innermost riding place outwards. At each second it
     * goes with the first one whose placement a body stands for then, and it stays at
     * rest without one.
     */
    carriersForPath(path: readonly string[]): readonly ICarrier[];
    poseTableAt(moved: readonly ISceneReader.IMoved[]): IPosedTable;
    deltasAt(
      moved: readonly ISceneReader.IMoved[],
    ): ReadonlyMap<string, IAutoMovieRigidTransform> | null;
    poseAt(
      moved: readonly ISceneReader.IMoved[],
      baseStage: IAutoMovieCompiledEnvironment | null,
    ): IPosedInstant;
    transformAnchor(
      anchorPath: readonly string[],
      restFrame: IAutoMovieRigidTransform,
      deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null,
    ): IAutoMovieRigidTransform;
  }
}
