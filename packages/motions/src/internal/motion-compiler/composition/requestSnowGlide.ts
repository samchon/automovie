import { normalizeSnowGlide } from "../../snow/normalizeSnowGlide";
import { planSnowGlide } from "../../surface-glide/planSnowGlide";
import type { IMotionActionRequests } from "./IMotionActionRequests";

/** Normalize the authored technique before planning the underlying glide. */
export function requestSnowGlide(
  context: IMotionActionRequests["snowGlide"][0],
): ReturnType<typeof planSnowGlide> {
  return planSnowGlide({
    ...context,
    params: normalizeSnowGlide(context.params),
  });
}
