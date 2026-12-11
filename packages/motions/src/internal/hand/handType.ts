import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { retimeHumanPart } from "../prepared-motion-travel/retimeHumanPart";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Type text on a keyboard prop with the index fingertips.
 */
export function handType<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IType<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const prepared: IAutoMovieMotionHumanHand.IPreparedTyping = AutoMovieMotionHumanHand.prepareTyping(
    { ...context, offset: context.offset + start },
    { ...props, placement: props.placement ?? "overlay" },
  );
  HumanMotionBound.within(
    "typing.end",
    start + prepared.end,
    start,
    props.phases.end,
    "s",
  );
  return retimeHumanPart(prepared.part, {
    offset: start,
    scale: 1,
    sourceEnd: prepared.end,
    targetEnd: props.phases.end,
  });
}
