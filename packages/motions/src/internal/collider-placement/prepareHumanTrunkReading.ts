import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { listResolvedBones } from "../prop-interception/listResolvedBones";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import type { IHumanTrunkReading } from "../trunk-pose/IHumanTrunkReading";
import type { IHumanTrunkReadingInput } from "../trunk-pose/IHumanTrunkReadingInput";
import type { IHumanTrunkSurface } from "../trunk-pose/IHumanTrunkSurface";
import { prepareHumanTrunkBones } from "../body-kinematics/prepareHumanTrunkBones";
import { prepareHumanTrunkSurfaceOf } from "../trunk-pose/prepareHumanTrunkSurfaceOf";

/*
 * Solve one posture's trunk once for every region and ray an operation reads:
 * one forward-kinematics pass over the regions' bones and, when it casts, the
 * midline bones, then each region's surface and the placed midline colliders.
 * Read the result with `prepareReadHumanTrunkRegion` and `castHumanTrunk`.
 */
export function prepareHumanTrunkReading(
  input: Omit<IHumanTrunkReadingInput, "posture">,
): (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkReading {
  const { body, regions }: Omit<IHumanTrunkReadingInput, "posture"> = input;
  const frames: readonly IAutoMovieHumanoidSurfaces.IFrame[] = regions.map(
    (region: AutoMovieHumanoidRegion): IAutoMovieHumanoidSurfaces.IFrame =>
      body.surfaces.regions[region],
  );
  const surfaceOf: readonly ReturnType<typeof prepareHumanTrunkSurfaceOf>[] =
    frames.map(prepareHumanTrunkSurfaceOf);
  const surfaces: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly IAutoMovieResolvedBone[] = prepareHumanTrunkBones({
    body,
    bones: [
      ...frames.map(
        (frame: IAutoMovieHumanoidSurfaces.IFrame): AutoMovieHumanoidBone =>
          frame.bone,
      ),
      ...(input.casts ? HUMAN_TRUNK_MIDLINE : []),
    ],
  });
  const casts: boolean = input.casts;
  const count: number = frames.length;
  const reach: number = 2 * body.measure.stature;
  const placed: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (posture: IAutoMovieMotionHumanPosture): IHumanTrunkReading => {
    const solved: readonly IAutoMovieResolvedBone[] = surfaces(posture);
    return {
      regions,
      surfaces: surfaceOf.map(
        (
          read: ReturnType<typeof prepareHumanTrunkSurfaceOf>,
          i: number,
        ): IHumanTrunkSurface => read(solved[i]!),
      ),
      // The posture owner's collider placement reads its frames by bone name.
      colliders: casts
        ? placed(listResolvedBones(solved.slice(count)))
        : [],
      reach,
    };
  };
}

/*
 * The bones a trunk ray is tested against: the midline ones, none with a side.
 */
const HUMAN_TRUNK_MIDLINE: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "jaw",
];
