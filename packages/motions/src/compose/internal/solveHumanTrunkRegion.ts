import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanTrunkRegionInput } from "./IHumanTrunkRegionInput";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";
import { solveHumanTrunkBones } from "./solveHumanTrunkBones";

/*
 * One region's world point and unit outward normal on a posture's trunk. Use
 * `prepareHumanTrunkReading` for several regions or rays of one posture.
 */
export function solveHumanTrunkRegion(
  input: IHumanTrunkRegionInput,
): IHumanTrunkSurface {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    input.body.surfaces.regions[input.region];
  const [bone]: readonly IAutoMovieResolvedBone[] = solveHumanTrunkBones({
    body: input.body,
    posture: input.posture,
    bones: [frame.bone],
  });
  return humanTrunkSurfaceOf(frame, bone!);
}
