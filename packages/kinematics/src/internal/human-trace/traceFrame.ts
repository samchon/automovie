import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import type { ReadTraceFrame } from "./ReadTraceFrame";

/**
 * Read the frame of a path that an arm follows, which that arm must not carry.
 *
 * @param props.prop The prop in the tracing hand, null for a bare hand.
 */
export function traceFrame(props: {
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  readonly side: AutoMovieHumanSide;
  readonly prop: string | null;
  readonly target: Target;
  readonly start: number;
  readonly end: number;
}): Result<ReadTraceFrame, Finding, null> {
  const { context, row, side, prop, target, start, end } = props;
  if (target.type === "world")
    return { success: true, value: () => ({ success: true, value: target.transform }) };
  let source: Target = target;
  while (source.type === "offset" || source.type === "extended" || source.type === "proportional")
    source = source.of;
  const id: string | undefined = source.type === "held" ? source.prop :
    source.type === "root" || source.type === "link" || source.type === "site" || source.type === "centre"
      ? source.entity ?? row.performer : undefined;
  const name: string | undefined = source.type === "site" ? source.site :
    source.type === "link" ? source.link : undefined;
  const bone: string | undefined = name && (context.rigs.get(row.performer)?.sites.get(name)?.bone ?? name);
  if ((id !== undefined && id === prop) || (id === row.performer && bone !== undefined &&
      (bone === side + "Hand" || bone === side + "LowerArm" || bone === side + "UpperArm")))
    return motionFailure("motion.trace", "conflict", id!, "a carrier independent of the tracing arm",
      "The trace cannot follow its own fitted frame.", [row.action, "frame"]);

  if (target.type === "held") {
    const socket: string = side === "left" ? "gripLeft" : "gripRight";
    const support = context.custody?.find((item) => item.prop === target.prop &&
      item.interval.start <= start && end <= item.interval.end &&
      (item.site === "gripLeft" || item.site === "gripRight"));
    if (!support || (support.carrier === row.performer && support.site === socket))
      return motionFailure("motion.trace", "reference", target.prop, "an independently held frame throughout the trace",
        "The supporting tool has no independent grip.", [row.action, "frame", "prop"]);
    return { success: true, value(instant) {
      const frame = context.props.carrier?.(target.prop, undefined, instant);
      return frame ? { success: true, value: frame } : motionFailure("motion.trace", "reference", target.prop,
        "a placed supporting tool", "The supporting grip has no frame.", [row.action, "frame"]);
    } };
  }
  return { success: true, value: (instant, owner) => goalFrame(context, target, instant, owner) };
}
