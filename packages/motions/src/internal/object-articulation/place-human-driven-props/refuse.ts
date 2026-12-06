import type { IAutoMovieMotionHumanPreparedProp } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a prepared prop track the drive cannot place. */
export function refuse(
  track: IAutoMovieMotionHumanPreparedProp,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `props.${track.prop}.track`,
    value: track.prop,
    reason,
    fix,
  });
}
