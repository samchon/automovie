import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanTrunkRegionInput } from "./IHumanTrunkRegionInput";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";
import { prepareHumanTrunkBones } from "./solveHumanTrunkBones";

/*
 * One region's world point and unit outward normal on a posture's trunk. Use
 * `prepareHumanTrunkReading` for several regions or rays of one posture.
 */
export function prepareHumanTrunkRegion(
  input: Omit<IHumanTrunkRegionInput, "posture">,
): (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkSurface {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    input.body.surfaces.regions[input.region];
  const bones: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly IAutoMovieResolvedBone[] = prepareHumanTrunkBones({
    body: input.body,
    bones: [frame.bone],
  });
  return (posture: IAutoMovieMotionHumanPosture): IHumanTrunkSurface =>
    humanTrunkSurfaceOf(frame, bones(posture)[0]!);
}
