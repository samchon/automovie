import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IBoardContext as IHumanSupportFrameBoardContext } from "./IBoardContext";
import { entered as humanSupportFrameEntered } from "./entered";
import { prepareAt as humanSupportFramePrepareAt } from "./prepareAt";

/**
 * Refuse stepping from the ground onto a moving prop faster than the gait can
 * match: getting on is a step at a matched speed, so a support that moves
 * faster at the action's start than the gait's own speed cannot be boarded. A
 * body already on that prop is not boarding.
 * Parameter context: The action's context.
 * Parameter prop: The prop stepped onto.
 * Parameter speed: The gait's speed, m/s.
 * A `base` refusal on `on` with the speeds and the
 * fix.
 */
export function board(
  context: IHumanSupportFrameBoardContext,
  prop: string,
  speed: number,
): void {
  const current: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameEntered(context);
  if (current.kind === "prop" && current.subject === prop) return;
  const moving: number = AutoMovieEngineVector3.length(
    humanSupportFramePrepareAt(context, { kind: "prop", subject: prop })(context.offset)
      .velocity,
  );
  if (moving > speed)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "on",
      value: moving,
      feasible: { kind: "range", minimum: 0, maximum: speed, unit: "m/s" },
      reason: `${prop} moves at ${moving.toFixed(2)} m/s, faster than the gait's ${speed.toFixed(2)} m/s, so it cannot be stepped onto`,
      fix: `slow ${prop} to the gait's speed before boarding it, or board it at a faster pace`,
    });
}
