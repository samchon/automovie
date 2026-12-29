import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingRidingSupport,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

/**
 * Fast structural check whether a part-space tree declares any riding child space (`child.ride`).
 * Allows direct staging and environment-rig readers to skip part-space binding with zero work
 * when no riding places exist.
 */
export function hasSpaceRide(space: IAutoMoviePartSpace): boolean {
  for (const child of space.children ?? []) {
    if (child.ride !== undefined) return true;
    if (hasSpaceRide(child.space)) return true;
    if ("repeat" in child && child.repeat?.byKey !== undefined) {
      for (const override of Object.values(child.repeat.byKey)) {
        if (override.space !== undefined && hasSpaceRide(override.space)) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Resolve a staged body's `replaces` (`path` + optional `iterations` repeat indices) to the
 * compiled occurrence path in `placed.occurrences` (#8811).
 *
 * When `iterations` is empty, matches `path` directly. When `iterations` is nonempty, walks
 * `space` (when supplied) inserting the `iterations[k]`-th expanded repeat member key after each
 * repeated child space along `path`, falling back to matching `occ.path` directly if already expanded.
 */
export function resolveOccurrencePathForReplacement(
  replaces: IAutoMovieStagingBody.IPlacement,
  space?: IAutoMoviePartSpace,
): readonly string[] {
  const { path, iterations } = replaces;
  if (iterations.length === 0 || space === undefined) return path;
  const resolved: string[] = [];
  let current: IAutoMoviePartSpace = space;
  let iterIdx: number = 0;
  for (let i: number = 0; i < path.length; ++i) {
    const seg: string = path[i]!;
    resolved.push(seg);
    const child = current.children?.find((c) => c.name === seg);
    if (child === undefined) {
      // Remaining segments address a leaf placement or nested part copy inside `current`.
      for (let j: number = i + 1; j < path.length; ++j) resolved.push(path[j]!);
      break;
    }
    if ("repeat" in child && child.repeat !== undefined) {
      if (iterIdx < iterations.length) {
        const index: number = iterations[iterIdx++]!;
        const { keys } = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
        const key: string | undefined = keys[index];
        if (key !== undefined) {
          resolved.push(key);
          const override = child.repeat.byKey?.[key];
          current = override?.space ?? child.space;
          continue;
        }
      }
      // If `path` already included the literal member key as `path[i + 1]`, follow it directly.
      const nextSeg: string | undefined = path[i + 1];
      if (nextSeg !== undefined) {
        resolved.push(nextSeg);
        ++i;
        const override = child.repeat.byKey?.[nextSeg];
        current = override?.space ?? child.space;
        continue;
      }
    }
    current = child.space;
  }
  return resolved;
}

/**
 * Project compiled riding places from `IAutoMovieGeometryPartSpaceCompiled` into Kinematics
 * environment-rig moving link descriptors (`AutoMovieKinematicsRigMaking.IRidingPlace`),
 * folding each carrying port's rest transform into `carrierWorldFrame` and `worldFrame` (#8811).
 */
export function buildEnvironmentRidingPlaces(
  placed: IAutoMovieGeometryPartSpaceCompiled,
): readonly AutoMovieKinematicsRigMaking.IRidingPlace[] {
  const rides = placed.ridingPlaces;
  if (!rides || rides.length === 0) return [];
  const occByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
  for (const occ of placed.occurrences) occByKey.set(JSON.stringify(occ.path), occ);

  const out: AutoMovieKinematicsRigMaking.IRidingPlace[] = [];
  for (const ride of rides) {
    const carrierOcc = occByKey.get(JSON.stringify(ride.part));
    let carrierWorld: IAutoMovieTransform = carrierOcc
      ? carrierOcc.worldFrame
      : IDENTITY_TRANSFORM;
    if (
      carrierOcc !== undefined &&
      ride.port !== null &&
      Object.hasOwn(carrierOcc.compiled.ports, ride.port)
    ) {
      carrierWorld = AutoMovieGeometryTransform.compose(
        carrierOcc.worldFrame,
        carrierOcc.compiled.ports[ride.port]!.restFrame,
      );
    }
    const carrierWorldFrame: IAutoMovieRigidTransform = toRigid(carrierWorld);
    const worldFrame: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(carrierWorldFrame)(
        ride.restOffset,
      );
    out.push({
      path: ride.path,
      parentPath: ride.parentPath,
      restOffset: ride.restOffset,
      carrierWorldFrame,
      worldFrame,
    });
  }
  return out;
}

/**
 * Shared Compiler binder computing default riding supports once across both direct
 * `installStaging` and `partSpace.play` (#8811).
 *
 * Binds compiled occurrences, carrier ports (`portSpec.link`, `restFrame`, `frame`),
 * and repeated child spaces (`body.replaces.iterations`) into `IAutoMovieStagingRidingSupport`
 * records without suppressing riders due to authored goals, keys, unchosen choices, or
 * future support relations—Kinematics resolves actual default support intervals after
 * choice selection and scheduling.
 */
export function bindRidingSupports(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly placed: IAutoMovieGeometryPartSpaceCompiled;
  readonly space?: IAutoMoviePartSpace;
  readonly standsFor?: ReadonlyMap<string, string>;
  readonly compiledByBody?: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>;
  readonly internalId: (stem: string) => string;
}): {
  readonly supports: readonly IAutoMovieStagingRidingSupport[];
  readonly metadataById: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;
  readonly carrierLinksByBody: ReadonlyMap<string, ReadonlySet<string>>;
} {
  const ridingPlaces = props.placed.ridingPlaces;
  if (!ridingPlaces || ridingPlaces.length === 0) {
    return {
      supports: [],
      metadataById: new Map(),
      carrierLinksByBody: new Map(),
    };
  }

  const occByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
  for (const occ of props.placed.occurrences) {
    occByKey.set(JSON.stringify(occ.path), occ);
  }

  // Build occurrence-key -> staged body id map supporting both direct paths and `iterations`.
  const standsFor = new Map<string, string>(props.standsFor ?? []);
  for (const body of props.bodies) {
    if (body.replaces === undefined) continue;
    const occPath = resolveOccurrencePathForReplacement(body.replaces, props.space);
    const key = JSON.stringify(occPath);
    if (!standsFor.has(key) && occByKey.has(key)) {
      standsFor.set(key, body.id);
    }
  }

  const carrierLinksByBody = new Map<string, Set<string>>();
  const ridingByKey = new Map<
    string,
    IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
  >();
  for (const ride of ridingPlaces) {
    ridingByKey.set(ride.path.join("/"), ride);
    const carrierKey = JSON.stringify(ride.part);
    const carrierBodyId = standsFor.get(carrierKey);
    if (carrierBodyId === undefined) continue;
    const compiled =
      props.compiledByBody?.get(carrierBodyId) ?? occByKey.get(carrierKey)?.compiled;
    let linkSet = carrierLinksByBody.get(carrierBodyId);
    if (!linkSet) {
      linkSet = new Set();
      carrierLinksByBody.set(carrierBodyId, linkSet);
    }
    const portLink =
      ride.port !== null && compiled && Object.hasOwn(compiled.ports, ride.port)
        ? compiled.ports[ride.port]!.link
        : compiled?.rootLink ?? "root";
    linkSet.add(portLink);
  }

  const supports: IAutoMovieStagingRidingSupport[] = [];
  const metadataById = new Map<
    string,
    { readonly support: string; readonly base: string }
  >();

  for (const body of props.bodies) {
    if (body.fixed || body.replaces === undefined) continue;
    const occPath = resolveOccurrencePathForReplacement(body.replaces, props.space);
    const bodyOcc = occByKey.get(JSON.stringify(occPath));
    if (!bodyOcc) continue;

    // Locate deepest riding ancestor space strictly containing `occPath`.
    let deepest: IAutoMovieGeometryPartSpaceCompiled.IRidingPlace | undefined;
    for (const ride of ridingPlaces) {
      if (ride.path.length >= occPath.length) continue;
      let match: boolean = true;
      for (let s: number = 0; s < ride.path.length; ++s) {
        if (ride.path[s] !== occPath[s]) {
          match = false;
          break;
        }
      }
      if (match && (!deepest || ride.path.length > deepest.path.length)) {
        deepest = ride;
      }
    }
    if (!deepest) continue;

    // Walk up the riding chain to the nearest ancestor carried by a distinct staged body.
    let carrierRide:
      | IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
      | undefined;
    let carrierBodyId: string | undefined;
    let cursor:
      | IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
      | undefined = deepest;
    while (cursor !== undefined) {
      const candidateBody = standsFor.get(JSON.stringify(cursor.part));
      if (candidateBody !== undefined && candidateBody !== body.id) {
        carrierRide = cursor;
        carrierBodyId = candidateBody;
        break;
      }
      cursor =
        cursor.parentPath !== null
          ? ridingByKey.get(cursor.parentPath.join("/"))
          : undefined;
    }
    if (carrierRide === undefined || carrierBodyId === undefined) continue;

    const carrierOcc = occByKey.get(JSON.stringify(carrierRide.part));
    const carrierCompiled =
      props.compiledByBody?.get(carrierBodyId) ?? carrierOcc?.compiled;
    if (!carrierOcc || !carrierCompiled) continue;

    let carrierLink: string | undefined;
    let localOffset: IAutoMovieRigidTransform;
    if (
      carrierRide.port !== null &&
      Object.hasOwn(carrierCompiled.ports, carrierRide.port)
    ) {
      const portSpec = carrierCompiled.ports[carrierRide.port]!;
      const carrierPortRestWorld = AutoMovieGeometryTransform.compose(
        carrierOcc.worldFrame,
        portSpec.restFrame,
      );
      const relFromPort = AutoMovieGeometryRigidTransform.prepareRelative(
        toRigid(carrierPortRestWorld),
      )(toRigid(bodyOcc.worldFrame));
      localOffset = AutoMovieGeometryRigidTransform.prepareCompose(
        toRigid(portSpec.frame),
      )(relFromPort);
      if (portSpec.link !== carrierCompiled.rootLink) {
        carrierLink = portSpec.link;
      }
    } else {
      localOffset = AutoMovieGeometryRigidTransform.prepareRelative(
        toRigid(carrierOcc.worldFrame),
      )(toRigid(bodyOcc.worldFrame));
    }

    const id = props.internalId(`__part_ride_${body.id}`);
    metadataById.set(id, { support: carrierBodyId, base: body.id });
    supports.push({
      id,
      rider: body.id,
      carrier: carrierBodyId,
      ...(carrierLink !== undefined ? { carrierLink } : {}),
      localOffset,
      ...(body.replaces.from !== undefined ? { from: body.replaces.from } : {}),
      restWorld: toRigid(bodyOcc.worldFrame),
    });
  }

  return { supports, metadataById, carrierLinksByBody };
}

/**
 * Resolve default riding supports for a direct `IAutoMovieStaging` whose bodies reference
 * an environment declaring a riding `space` (#8811).
 *
 * Performs zero environment or part-space work when no body declares `replaces`, no body
 * references an `"environment"`, or no referenced environment's `space` declares `child.ride`.
 */
export function resolveStagingRidingSupports(props: {
  readonly staging: IAutoMovieStaging;
  readonly readEnvironment: (
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ) => IAutoMovieEnvironmentDeclaration | undefined;
  readonly resolveSpace: (
    space: IAutoMoviePartSpace,
  ) => IAutoMovieGeometryPartSpaceCompiled | null;
}): readonly IAutoMovieStagingRidingSupport[] {
  const { staging, readEnvironment, resolveSpace } = props;
  if (!staging.bodies.some((b) => b.replaces !== undefined && !b.fixed)) {
    return [];
  }
  const names = new Set<string>(staging.statements.map(({ id }) => id));
  const internalId = (stem: string): string => {
    let id: string = stem;
    for (let suffix = 1; names.has(id); ++suffix) id = `${stem}_${suffix}`;
    names.add(id);
    return id;
  };
  const collected: IAutoMovieStagingRidingSupport[] = [];
  const seenRiders = new Set<string>();
  for (const body of staging.bodies) {
    if (body.rig.type !== "reference" || body.rig.target !== "environment") continue;
    const decl = readEnvironment(body.rig.id, body.rig.scope);
    if (decl?.space === undefined || !hasSpaceRide(decl.space)) continue;
    const placed = resolveSpace(decl.space);
    if (placed === null || !placed.ridingPlaces?.length) continue;
    const bound = bindRidingSupports({
      bodies: staging.bodies,
      placed,
      space: decl.space,
      internalId,
    });
    for (const support of bound.supports) {
      if (seenRiders.has(support.rider)) continue;
      seenRiders.add(support.rider);
      collected.push(support);
    }
  }
  return collected;
}

const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
