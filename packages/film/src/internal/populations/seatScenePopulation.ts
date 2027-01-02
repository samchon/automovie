import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
  AutoMovieGeometryWorld,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationDesign,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlacePopulation } from "../reader/preparePlacePopulation";
import { ridingPathId } from "../reader/ridingPathId";
import type { IScenePopulations } from "./IScenePopulations";
import type { readPopulationPlace } from "./readPopulationPlace";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Give a crowd that is bound to sites, lanes or a region the places of those anchors.
 *
 * The seats become an explicit layout in the frame of the design, so its cues,
 * marks and heroes mean what they mean for any crowd. Everything is read at rest.
 * What carries a seat later moves its member as one rigid piece.
 *
 * @param tell Takes what the seating could not follow.
 * @param prepareGround Shares the environment's ground reader across designs.
 * @returns Null for a design that names no anchor, which keeps its own layout.
 */
export function seatScenePopulation(
  design: IAutoMoviePopulationDesign,
  place: readPopulationPlace.IPlace,
  tell: (reason: string) => void,
  prepareGround = AutoMovieGeometryWorld.prepareGroundSample,
): seatScenePopulation.IResult | null {
  const { place: binding, anchor, facingDeg, lean = 0 } = design;
  const named: boolean =
    (binding?.sites?.length ?? 0) + (binding?.lanes?.length ?? 0) > 0;
  const region: string | undefined =
    binding?.region && ridingPathId(binding.region);
  if (binding === undefined || (!named && region === undefined)) return null;

  const anchors: ReadonlyMap<string, IAutoMovieEnvironmentAnchor> = place.anchors();
  // A region without sites seats its members at the anchors that lie in it.
  const sites: readonly IAutoMovieEnvironmentAnchor["path"][] | undefined = named
    ? binding.sites
    : [...anchors]
        .filter(([key]) => key === region || key.startsWith(`${region}/`))
        .map(([, { path }]) => path);
  const grounded: boolean = binding.ground === true || design.grounded === true;
  const surfaces = grounded ? place.ground().surfaces : [];
  let sample: ReturnType<typeof prepareGround> | undefined;
  const { members, findings } = preparePlacePopulation({
    // A hero stands at its own seat. The inventory takes that seat out of the crowd.
    design: { ...design, heroes: [], place: { ...binding, ...(sites && { sites }) } },
    second: 0,
    resolveAnchor: (path): IAutoMovieRigidTransform | null =>
      anchors.get(ridingPathId(path))?.frame ?? null,
    ...(surfaces.length > 0 && {
      sampleGround: ({ x, y, z }) => {
        sample ??= prepareGround(surfaces);
        // A seat under a balcony stays on its own floor.
        const hit = sample({ x, z, below: y }) ?? sample({ x, z });
        return hit && {
          height: hit.height,
          ...(hit.normal && { normal: hit.normal }),
        };
      },
    }),
  });
  for (const reason of findings) tell(reason);

  const heading: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.prepareAxisAngle(UP)(facingDeg);
  const local = AutoMovieGeometryRigidTransform.prepareRelative({
    position: anchor,
    rotation: heading,
  });
  const transforms: IAutoMovieExplicitInstanceTransform[] = [];
  const seats: IScenePopulations.ISeat[] = [];
  for (const { key, path, position, rotation, groundNormal, prototype, dress } of members) {
    const slot: number = transforms.length;
    const frame: IAutoMovieRigidTransform = local({
      position,
      rotation: leanTo(rotation, groundNormal, lean),
    });
    transforms.push({
      id: key,
      translation: frame.position,
      rotation: frame.rotation,
      prototype,
      ...dress,
    });
    seats.push({ slot, path, frame: anchors.get(key)!.frame });
  }
  return {
    design: {
      id: design.id,
      model: design.model,
      ...(design.lod && { lod: design.lod }),
      ...(design.prototypes && { prototypes: design.prototypes }),
      count: transforms.length,
      layout: { kind: "explicit", transforms },
      anchor,
      facingDeg,
      // The seats already have their heights and their lean.
      grounded: false,
      seed: design.seed,
      ...(design.variation && { variation: design.variation }),
      ...(design.heroes && { heroes: design.heroes }),
    },
    seats,
  };
}

/** Turn a frame the shortest way from the vertical to its share of the ground's normal. */
function leanTo(
  rotation: IAutoMovieQuaternion,
  normal: IAutoMovieVector3,
  lean: number,
): IAutoMovieQuaternion {
  if (lean === 0 || (normal.x === 0 && normal.z === 0)) return rotation;
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
    x: normal.x * lean,
    y: 1 - lean + normal.y * lean,
    z: normal.z * lean,
  });
  return AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.normalize({ x: up.z, y: 0, z: -up.x, w: 1 + up.y }),
    rotation,
  );
}

export namespace seatScenePopulation {
  export interface IResult {
    /** The design with its seats as its layout. */
    readonly design: IAutoMoviePopulationDesign;

    /** The seats in the order of the slots. */
    readonly seats: readonly IScenePopulations.ISeat[];
  }
}
