import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * A joint's flexion limit in the range table, degrees; 0 where the joint has
 * no flexion range (`AutoMovieMotionHumanRange.limit`, read here directly so
 * the solver imports no owner that reads it back).
 */
export function humanTrunkPoseFlexionLimit(bone: AutoMovieHumanoidBone): number {
  return AutoMovieEngineDefaultHumanoidRom[bone]?.flexion?.max ?? 0;
}
