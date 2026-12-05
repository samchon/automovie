import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanInstance, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareInstancePosture } from "../../ensemble/prepareInstancePosture";

import { RATE as INSTANCE_RATE } from "./RATE";
import { TURN as INSTANCE_TURN } from "./TURN";

/*
 * An instanced member: a performer that displays a template member's placed
 * posture, read whole film frames earlier and moved rigidly by the offset it
 * stands at from the template, so a rear rank marching with its front rank
 * costs no plans and no fits of its own.
 *
 * At its start the law reads where it stands relative to the template, in the
 * template's heading frame: an offset and a turn. Each posture is the
 * template's at `t - shift / 24` with the root, every limb goal's world point
 * and bend, and every goal's rotation moved by that offset and turn about the
 * template's root; a goal's contact lies in its end joint's own rest frame and
 * turns with the joint, so it is kept; joint angles are the template's. So the
 * instance's feet are planted where the template's are, moved, and a gaze layer
 * on it still looks at its own target. The move stays rigid only while the
 * template keeps its heading, so a span in which the template turns by more
 * than `TURN` refuses (a wheel needs full members), and so does a template on
 * another body, whose limbs the instance would carry. A goal attached to a bone
 * is in that bone's frame and is kept; a goal that keeps clear of or rests on
 * world colliders is refused, since those belong to the template's place. The
 * instance gives up its own per-step draws for one whole-frame shift: the
 * declared price of `IHumanEnsemble.detail`.
 *
 * Its contact windows are none: a planted goal it carries is the template's,
 * moved, and the slip of an instance is the template's own.
 */

/**
 * Plan an instance.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the template is on another body, turns over the
 * span, or carries a goal kept clear of world colliders.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanInstance.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanInstance.IParams = context.params;
  const shift: number = Math.round(p.shift ?? 0);
  if (p.duration <= 0 || shift < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: p.duration > 0 ? "shift" : "duration",
      value: p.duration > 0 ? shift : p.duration,
      reason:
        "an instance lasts a positive time and lags by a whole number of frames",
      fix: "give a positive span and a whole, nonnegative shift",
    });
  return {
    end: p.duration,
    events: [],
    contacts: [],
    posture: prepareInstancePosture({
      name: p.of,
      template: context.performer(p.of),
      body: context.body,
      entered: context.entry.posture,
      start: context.offset,
      end: p.duration,
      lag: shift / INSTANCE_RATE,
      turnLimit: INSTANCE_TURN,
      rate: INSTANCE_RATE,
    }),
  };
}
