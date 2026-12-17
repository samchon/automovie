import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { HUMAN_CUT_WINDOWS } from "./HUMAN_CUT_WINDOWS";
import { readHumanCutBlendSeconds } from "./readHumanCutBlendSeconds";

/** State one cut with its named window and blend resolved. */
export function defineHumanCutRow(
  props: IAutoMovieMotionHumanCut.IRow,
): IAutoMovieMotionHumanInterruptRow {
  return {
    window:
      typeof props.window === "string"
        ? HUMAN_CUT_WINDOWS[props.window]
        : props.window,
    kind: props.kind ?? "inertialize",
    entry: props.entry ?? 0,
    ...(props.keep === undefined ? {} : { keep: props.keep }),
    ...(props.blend === undefined
      ? {}
      : {
          blend:
            typeof props.blend === "string"
              ? readHumanCutBlendSeconds(props.blend)
              : props.blend,
        }),
    ...(props.marker === undefined ? {} : { marker: props.marker }),
  };
}
