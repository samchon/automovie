import type { IAutoMovieMotionHumanPreparedProp } from "@automovie/interface";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/** Refuse a prepared prop track the drive cannot place. */
export function refuse(
  track: IAutoMovieMotionHumanPreparedProp,
  reason: string,
  fix: string,
): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis: `props.${track.prop}.track`,
    value: track.prop,
    reason,
    fix,
  });
}
