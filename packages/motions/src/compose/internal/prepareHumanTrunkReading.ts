import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import type { IHumanTrunkReading } from "./IHumanTrunkReading";
import type { IHumanTrunkReadingInput } from "./IHumanTrunkReadingInput";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";
import { solveHumanTrunkBones } from "./solveHumanTrunkBones";

/*
 * Solve one posture's trunk once for every region and ray an operation reads:
 * one forward-kinematics pass over the regions' bones and, when it casts, the
 * midline bones, then each region's surface and the placed midline colliders.
 * Read the result with `readHumanTrunkRegion` and `castHumanTrunk`.
 */
export function prepareHumanTrunkReading(
  input: IHumanTrunkReadingInput,
): IHumanTrunkReading {
  const frames: readonly IAutoMovieHumanoidSurfaces.IFrame[] =
    input.regions.map(
      (region: AutoMovieHumanoidRegion): IAutoMovieHumanoidSurfaces.IFrame =>
        input.body.surfaces.regions[region],
    );
  const midline: readonly AutoMovieHumanoidBone[] = input.casts
    ? HUMAN_TRUNK_MIDLINE
    : [];
  const solved: readonly IAutoMovieResolvedBone[] = solveHumanTrunkBones({
    body: input.body,
    posture: input.posture,
    bones: [
      ...frames.map(
        (frame: IAutoMovieHumanoidSurfaces.IFrame): AutoMovieHumanoidBone =>
          frame.bone,
      ),
      ...midline,
    ],
  });
  return {
    regions: input.regions,
    surfaces: frames.map(
      (
        frame: IAutoMovieHumanoidSurfaces.IFrame,
        i: number,
      ): IHumanTrunkSurface => humanTrunkSurfaceOf(frame, solved[i]!),
    ),
    // The posture owner's collider placement reads its frames by bone name.
    colliders:
      midline.length === 0
        ? []
        : HumanColliderPlacement(
            input.body,
            new Map(
              midline.map(
                (
                  bone: AutoMovieHumanoidBone,
                  i: number,
                ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
                  bone,
                  solved[frames.length + i]!,
                ],
              ),
            ),
          ),
    reach: 2 * input.body.measure.stature,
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
