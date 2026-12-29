import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ISceneReader } from "./ISceneReader";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const EMPTY_DELTAS: Readonly<Record<string, IAutoMovieRigidTransform>> =
  Object.freeze({});

interface IRidingPlaceBinding {
  readonly id: string;
  readonly path: readonly [string, ...string[]];
  readonly node: AutoMovieGeometryEnvironment.IRidingPlaceNode;
  readonly carrierKey: string;
  readonly restWorld: IAutoMovieRigidTransform;
  readonly restWorldInverse: IAutoMovieRigidTransform;
  readonly restCarrierWorld: IAutoMovieRigidTransform;
  readonly restLocalCarrierInParent: IAutoMovieRigidTransform;
  readonly placementIndices: readonly number[];
  readonly spaceIndices: readonly number[];
}

function toRigidFrame(t: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: t.translation, rotation: t.rotation };
}

function sameFrame(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  return (
    a.position.x === b.position.x &&
    a.position.y === b.position.y &&
    a.position.z === b.position.z &&
    a.rotation.x === b.rotation.x &&
    a.rotation.y === b.rotation.y &&
    a.rotation.z === b.rotation.z &&
    a.rotation.w === b.rotation.w
  );
}

/**
 * Prepare moving riding-place bindings (#8811) once per shot by consuming
 * Geometry's `AutoMovieGeometryModel.resolvePartSpace` compiled `ridingPlaces`
 * (topological parent-before-child order, validated ports and port-folded
 * `restOffset`) and indexing rest placements/spaces once per shot.
 *
 * Keeps one rest display for the layout across all instants and multiplies by
 * one rigid frame per riding link per instant via
 * `AutoMovieGeometryEnvironment.poseRidingPlaces` with zero per-frame layout
 * rebuilds and no global caches. Replaced inner occurrences carried by staged
 * bodies are excluded from placement delta application so Kinematics poses are
 * never double-transformed.
 */
export function prepareRidingPlaces(
  decl: IAutoMovieEnvironmentDeclaration,
  stage: IAutoMovieCompiledEnvironment,
  replacedPaths: readonly (readonly string[])[] = [],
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

  const resolvedSpace = AutoMovieGeometryModel.resolvePartSpace({
    space: decl.space,
    mass: "omit",
    replacedPaths,
  });
  const findings: string[] = [];
  if (!resolvedSpace.success) {
    for (const err of resolvedSpace.errors) findings.push(err.reason);
  }
  const compiled = resolvedSpace.value;
  const compiledRides = compiled?.ridingPlaces ?? [];
  if (compiled === null || compiledRides.length === 0) {
    return findings.length === 0
      ? null
      : {
          findings,
          ridingCount: 0,
          ownsAnchor: (): boolean => false,
          deltasAt: (): null => null,
          poseAt: (_moved, baseStage) => ({
            stage: baseStage,
            deltas: null,
            placementDeltas: EMPTY_DELTAS,
          }),
          transformAnchor: (_path, restFrame) => restFrame,
        };
  }

  // Exact rest carrier world frame from Geometry's validated occurrences and ports:
  // when `ride.port !== null`, Geometry folded `portSpec.restFrame` into `carrierWorld`
  // before computing `ride.restOffset`, so a stationary translated/rotated port yields
  // zero shift at rest.
  const occurrenceByKey = new Map(
    compiled.occurrences.map((occ) => [occ.path.join("/"), occ] as const),
  );
  const replacedKeys: Set<string> = new Set(
    replacedPaths.map((p) => p.join("/")),
  );
  const nodes: AutoMovieGeometryEnvironment.IRidingPlaceNode[] = [];
  const restCarrierWorldById: Map<string, IAutoMovieRigidTransform> = new Map();
  const ridePathById: Map<string, readonly [string, ...string[]]> = new Map();

  for (const ride of compiledRides) {
    const id: string = ride.path.join("/");
    const parentId: string | null =
      ride.parentPath !== null ? ride.parentPath.join("/") : null;
    const carrierKey: string = ride.part.join("/");
    const occ = occurrenceByKey.get(carrierKey);
    let carrierWorld: IAutoMovieRigidTransform =
      occ !== undefined ? toRigidFrame(occ.worldFrame) : IDENTITY_FRAME;
    if (occ !== undefined && ride.port !== null) {
      const portSpec = Object.hasOwn(occ.compiled.ports, ride.port)
        ? occ.compiled.ports[ride.port]
        : undefined;
      if (portSpec !== undefined) {
        carrierWorld = AutoMovieGeometryRigidTransform.prepareCompose(
          toRigidFrame(occ.worldFrame),
        )(toRigidFrame(portSpec.restFrame));
      }
    }
    restCarrierWorldById.set(id, carrierWorld);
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
      const candidate: string = path.slice(0, len).join("/");
      if (orderedIds.has(candidate)) return candidate;
    }
    return null;
  }

  // Pre-index each rest placement and space once to its deepest owning riding place.
  // Skip placements replaced by staged bodies (already carried in world space by Compiler/Kinematics).
  const placementsByRide: Map<string, number[]> = new Map();
  for (let i: number = 0; i < stage.placements.length; ++i) {
    const placementPath: readonly string[] = stage.placements[i]!.path;
    if (replacedKeys.has(placementPath.join("/"))) continue;
    const owner: string | null = deepestRidingOwner(placementPath);
    if (owner === null) continue;
    let bucket: number[] | undefined = placementsByRide.get(owner);
    if (bucket === undefined) {
      bucket = [];
      placementsByRide.set(owner, bucket);
    }
    bucket.push(i);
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

  // Compute each riding place's exact absolute rest world frame ONCE directly from
  // Geometry's port-folded carrier rest frame and `restOffset`, and derive each child's
  // rest local carrier frame relative to its actual parent place's rest world frame.
  const bindings: IRidingPlaceBinding[] = [];
  const bindingById: Map<string, IRidingPlaceBinding> = new Map();
  for (const node of nodes) {
    const restCarrierWorld: IAutoMovieRigidTransform =
      restCarrierWorldById.get(node.id) ?? IDENTITY_FRAME;
    const restWorld: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(restCarrierWorld)(
        node.restOffset,
      );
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
      carrierKey: node.part?.join("/") ?? "",
      restWorld,
      restWorldInverse: AutoMovieGeometryRigidTransform.inverse(restWorld),
      restCarrierWorld,
      restLocalCarrierInParent,
      placementIndices: placementsByRide.get(node.id) ?? [],
      spaceIndices: spacesByRide.get(node.id) ?? [],
    };
    bindings.push(binding);
    bindingById.set(node.id, binding);
  }

  function poseWorldDeltas(
    moved: readonly ISceneReader.IMoved[],
  ): ReadonlyMap<string, IAutoMovieRigidTransform> | null {
    if (bindings.length === 0 || moved.length === 0) return null;
    const movedByKey: Map<string, ISceneReader.IMoved> = new Map();
    for (const item of moved) {
      movedByKey.set(item.placement.path.join("/"), item);
    }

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
        // Preserve port offset on moving carrier root if rig doesn't expose port as a separate site.
        if (carried !== null) {
          frame = carried;
        } else {
          const occ = occurrenceByKey.get(binding.carrierKey);
          const portSpec =
            occ !== undefined &&
            Object.hasOwn(occ.compiled.ports, binding.node.port)
              ? occ.compiled.ports[binding.node.port]
              : undefined;
          frame =
            portSpec !== undefined
              ? AutoMovieGeometryRigidTransform.prepareCompose(m.root)(
                  toRigidFrame(portSpec.restFrame),
                )
              : m.root;
        }
      } else {
        frame = m.root;
      }
      instantCarrierWorld.set(binding.id, frame);
      if (!sameFrame(frame, binding.restCarrierWorld)) {
        anyCarrierMoved = true;
      }
    }
    if (!anyCarrierMoved) return null;

    // Compose riding places in topological parent-before-child order via Geometry.poseRidingPlaces.
    // Track each actual posed parent place world (including its `restOffset`) so:
    // - an unmoved child rides rigidly via `restLocalCarrierInParent`;
    // - an independently moved child converts its world carrier frame into its actual
    //   posed parent place's local coordinates (`inverse(posedParentWorld) * absCarrier`),
    //   preserving both parent `restOffset` and exact world placement without double-transform.
    const posedWorldById: Map<string, IAutoMovieRigidTransform> = new Map();
    const posedWorlds: ReadonlyMap<string, IAutoMovieRigidTransform> =
      AutoMovieGeometryEnvironment.poseRidingPlaces(
        nodes,
        (node): IAutoMovieRigidTransform => {
          const binding: IRidingPlaceBinding = bindingById.get(node.id)!;
          const parentWorld: IAutoMovieRigidTransform =
            node.parent !== null
              ? (posedWorldById.get(node.parent) ?? IDENTITY_FRAME)
              : IDENTITY_FRAME;
          const absCarrier: IAutoMovieRigidTransform | undefined =
            instantCarrierWorld.get(node.id);
          const localCarrier: IAutoMovieRigidTransform =
            absCarrier === undefined
              ? binding.restLocalCarrierInParent
              : node.parent === null
                ? absCarrier
                : AutoMovieGeometryRigidTransform.prepareCompose(
                    AutoMovieGeometryRigidTransform.inverse(parentWorld),
                  )(absCarrier);
          const composed: IAutoMovieRigidTransform =
            AutoMovieGeometryRigidTransform.prepareCompose(
              AutoMovieGeometryRigidTransform.prepareCompose(parentWorld)(
                localCarrier,
              ),
            )(node.restOffset);
          posedWorldById.set(node.id, composed);
          return localCarrier;
        },
      );

    const deltas: Map<string, IAutoMovieRigidTransform> = new Map();
    for (const binding of bindings) {
      const world: IAutoMovieRigidTransform | undefined = posedWorlds.get(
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
    return deltas.size === 0 ? null : deltas;
  }

  return {
    findings,
    ridingCount: bindings.length,
    ownsAnchor(anchorPath: readonly string[]): boolean {
      return deepestRidingOwner(anchorPath) !== null;
    },
    deltasAt(
      moved: readonly ISceneReader.IMoved[],
    ): ReadonlyMap<string, IAutoMovieRigidTransform> | null {
      return poseWorldDeltas(moved);
    },
    poseAt(
      moved: readonly ISceneReader.IMoved[],
      baseStage: IAutoMovieCompiledEnvironment | null,
    ): prepareRidingPlaces.IPosedInstant {
      if (baseStage === null || bindings.length === 0) {
        return { stage: baseStage, deltas: null, placementDeltas: EMPTY_DELTAS };
      }
      const deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null =
        poseWorldDeltas(moved);
      if (deltas === null) {
        return { stage: baseStage, deltas: null, placementDeltas: EMPTY_DELTAS };
      }
      const nextPlacements: IAutoMovieEnvironment.IPlacement[] =
        baseStage.placements.slice();
      const nextSpaces: IAutoMovieEnvironment.ISpace[] =
        baseStage.spaces.slice();
      const placementDeltas: Record<string, IAutoMovieRigidTransform> = {};
      for (const [rideId, delta] of deltas) {
        const binding: IRidingPlaceBinding = bindingById.get(rideId)!;
        const applyDelta =
          AutoMovieGeometryRigidTransform.prepareCompose(delta);
        for (const index of binding.placementIndices) {
          const prev: IAutoMovieEnvironment.IPlacement | undefined =
            nextPlacements[index];
          if (prev === undefined) continue;
          nextPlacements[index] = {
            ...prev,
            frame: applyDelta(prev.frame),
          };
          placementDeltas[prev.id] = delta;
        }
        for (const index of binding.spaceIndices) {
          const prev: IAutoMovieEnvironment.ISpace | undefined =
            nextSpaces[index];
          if (prev === undefined) continue;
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
        deltas,
        placementDeltas,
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

export namespace prepareRidingPlaces {
  /** One posed riding-place instant reusing the single rest display. */
  export interface IPosedInstant {
    readonly stage: IAutoMovieCompiledEnvironment | null;
    readonly deltas: ReadonlyMap<string, IAutoMovieRigidTransform> | null;
    readonly placementDeltas: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /** Prepared shot-lifetime riding-place handle. */
  export interface IPrepared {
    readonly findings: readonly string[];
    readonly ridingCount: number;
    ownsAnchor(anchorPath: readonly string[]): boolean;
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
