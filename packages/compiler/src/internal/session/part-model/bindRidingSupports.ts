import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
  IAutoMovieStagingRidingSupport,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareReplacementPaths } from "./prepareReplacementPaths";

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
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
  readonly pathOf?: (placement: IAutoMovieStagingBody.IPlacement) => readonly string[];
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
  const pathOf = props.pathOf ?? prepareReplacementPaths(props.space);
  const standsFor = new Map<string, string>(props.standsFor ?? []);
  for (const body of props.bodies) {
    if (body.replaces === undefined) continue;
    const occPath = pathOf(body.replaces);
    const key = JSON.stringify(occPath);
    if (!standsFor.has(key) && occByKey.has(key)) {
      standsFor.set(key, body.id);
    }
  }

  const carrierLinksByBody = new Map<string, Set<string>>();
  // Index literal segments so a single name containing "/" stays distinct
  // from two nested names. Each rider follows only its own branch.
  type Ride = IAutoMovieGeometryPartSpaceCompiled.IRidingPlace;
  interface IBranch {
    children?: Map<string, IBranch>;
    ride?: Ride;
  }
  const root: IBranch = {};
  for (const ride of ridingPlaces) {
    let branch = root;
    for (const segment of ride.path) {
      branch.children ??= new Map();
      let next: IBranch | undefined = branch.children.get(segment);
      if (!next) {
        next = {};
        branch.children.set(segment, next);
      }
      branch = next;
    }
    branch.ride = ride;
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
    const occPath = pathOf(body.replaces);
    const bodyOcc = occByKey.get(JSON.stringify(occPath));
    if (!bodyOcc) continue;

    // Locate deepest riding ancestor space strictly containing `occPath`.
    let branch: IBranch | undefined = root;
    let deepest: Ride | undefined = root.ride;
    for (let i = 0; i < occPath.length - 1; ++i) {
      branch = branch.children?.get(occPath[i]!);
      if (!branch) break;
      if (branch.ride) deepest = branch.ride;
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
      if (cursor.parentPath === null) break;
      let parent: IBranch | undefined = root;
      for (const segment of cursor.parentPath) parent = parent?.children?.get(segment);
      cursor = parent?.ride;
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
