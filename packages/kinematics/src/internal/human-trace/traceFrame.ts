import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { goalFrame } from "../human-goals/goalFrame";
import { motionFailure } from "../motion/motionFailure";
import type { ReadTraceFrame } from "./ReadTraceFrame";

export function traceFrame(
  context: IGoalContext,
  row: Reader.IAction,
  hold: Reader.ICustody,
  target: Target,
  start: number,
  end: number,
): Result<ReadTraceFrame, Finding, null> {
  if (target.type === "world")
    return { success: true, value: () => ({ success: true, value: target.transform }) };
  let source: Target = target;
  while (
    source.type === "offset" ||
    source.type === "extended" ||
    source.type === "proportional"
  )
    source = source.of;
  const id: string | undefined = source.type === "held" ? source.prop :
    source.type === "root" || source.type === "link" || source.type === "site" || source.type === "centre"
      ? (source.entity ?? row.performer) : undefined;
  const name: string | undefined = source.type === "site"
    ? source.site
    : source.type === "link"
      ? source.link
      : undefined;
  const bone: string | undefined = name &&
    (context.rigs.get(row.performer)?.sites.get(name)?.bone ??
    name);
  const arm: string = hold.site === "gripLeft" ? "left" : "right";
  if (id === hold.prop || (id === row.performer && bone &&
      (bone === arm + "Hand" ||
        bone === arm + "LowerArm" ||
        bone === arm + "UpperArm")))
    return motionFailure("motion.trace", "conflict", id, "a carrier independent of the tracing arm",
      "The trace cannot follow its own fitted frame.", [row.action, "frame"]);

  if (target.type === "held") {
    const { prop } = target;
    const support = context.custody?.find((item) => item.prop === prop &&
      item.interval.start <= start && end <= item.interval.end &&
      (item.site === "gripLeft" || item.site === "gripRight"));
    if (
      !support ||
      (support.carrier === hold.carrier &&
      support.site === hold.site)
    )
      return motionFailure("motion.trace", "reference", prop, "an independently held frame throughout the trace",
        "The supporting tool has no independent grip.", [row.action, "frame", "prop"]);
    return {
      success: true,
      value(instant) {
        const frame = context.props.carrier?.(prop, undefined, instant);
        return frame
          ? { success: true, value: frame }
          : motionFailure(
              "motion.trace",
              "reference",
              prop,
              "a placed supporting tool",
              "The supporting grip has no frame.",
              [row.action, "frame"],
            );
      },
    };
  }
  return {
    success: true,
    value: (instant, owner) => goalFrame(context, target, instant, owner),
  };
}
