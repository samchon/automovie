import type { IMotionActionRequests } from "../../motion-compiler/composition/IMotionActionRequests";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";
import { compileHumanSnowGlide } from "./compileHumanSnowGlide";

/**
 * Traverse a snow plane through an edge change or a Nordic pole stroke.
 */
export function humanSurfaceSnowGlide(
  context: IMotionActionRequests["snowGlide"][0],
): ReturnType<typeof compileHumanSnowGlide> {
  return compileHumanSnowGlide(context, {
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
  });
}
