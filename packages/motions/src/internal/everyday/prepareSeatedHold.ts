import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SEATED_HOLD_LAYERS } from "./SEATED_HOLD_LAYERS";

/** Place each requested layer over the seated entry on the same authored clock. */
export function prepareSeatedHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISeatedHold>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entered: ReturnType<typeof AutoMovieMotionHumanEntry.base> =
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
  if (!entered.success) return entered;
  const { rise, hold, fall, yaw, gaze, tilt }: AutoMovieMotionHumanEveryday.ISeatedHold = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"turn" | "settled" | "relax">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "turn", length: rise, fixed: true, event: false },
        // The gaze command publishes its own settled event at the end of the rise.
        { name: "settled", length: hold, fixed: true, event: gaze === undefined },
        { name: "relax", length: fall, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const operands: IAutoMovieMotionHumanOperand<"start" | "end" | "turn" | "settled" | "relax">[] = [];
  if (yaw !== undefined)
    operands.push({ type: "trunkTurn", props: { start: "start", end: "end", rise, fall, by: { type: "yaw", degrees: yaw } } });
  if (gaze !== undefined)
    operands.push({ type: "lookAt", props: { start: "start", end: "end", rise, fall, target: gaze, recruit: "head" } });
  if (tilt !== undefined)
    operands.push({ type: "lookTilt", props: { start: "start", end: "end", rise, fall, roll: tilt } });
  const layers: number =
    (yaw === undefined ? 0 : 1) |
      (gaze === undefined ? 0 : 2) |
      (tilt === undefined ? 0 : 4);
  return withContactWarnings(
    SEATED_HOLD_LAYERS[layers]!(context, {
      clocks: [clock.value],
      ...(operands.length === 0 ? {} : { operands }),
      get interrupts(): ReturnType<typeof defineHumanCuts> {
        return defineHumanCuts({
          rows: [{ target: "any", window: "anytime", blend: "smooth" }],
        });
      },
    }),
    clock,
  );
}
