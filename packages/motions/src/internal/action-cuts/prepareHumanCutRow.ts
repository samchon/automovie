import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CUT_WINDOWS } from "./HUMAN_CUT_WINDOWS";
import { readHumanCutBlendSeconds } from "./readHumanCutBlendSeconds";
import { requireHumanCutShare } from "./requireHumanCutShare";

/** Validate and default one declared interrupt row. */
export function prepareHumanCutRow(
  props: IAutoMovieMotionHumanCut.IRow,
): IAutoMovieMotionHumanInterruptRow {
  const window: IAutoMovieMotionHumanInterruptRow.IWindow =
    typeof props.window === "string"
      ? HUMAN_CUT_WINDOWS[props.window]
      : props.window;
  const entry: number | string = props.entry ?? 0;
  requireHumanCutShare("window.start", window.start);
  requireHumanCutShare("window.end", window.end);
  requireHumanCutShare("entry", entry);
  if (
    typeof window.start === "number" &&
    typeof window.end === "number" &&
    window.end < window.start
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "window.end",
      value: window.end,
      feasible: {
        kind: "range",
        minimum: window.start,
        maximum: 1,
        unit: "",
      },
      reason: `the window closes at ${window.end}, before it opens at ${window.start}`,
      fix: "close the window at or after its start",
    });
  const duration: number | undefined =
    typeof props.blend === "string"
      ? readHumanCutBlendSeconds(props.blend)
      : props.blend;
  if (duration !== undefined && duration < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "blend",
      value: duration,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: `a blend of ${duration} s`,
      fix: "give the blend 0 or more seconds",
    });
  return {
    window,
    kind: props.kind ?? "inertialize",
    entry,
    ...(props.keep === undefined ? {} : { keep: props.keep }),
    ...(duration === undefined ? {} : { blend: duration }),
    ...(props.marker === undefined ? {} : { marker: props.marker }),
  };
}
