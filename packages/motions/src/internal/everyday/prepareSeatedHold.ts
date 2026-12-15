import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrunk,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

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
  const phases: typeof clock.value = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
  const window: Pick<IAutoMovieMotionHumanLook.IAt<"start" | "end" | "turn" | "settled" | "relax">, "phases" | "start" | "end" | "rise" | "fall"> =
    { phases, start: "start", end: "end", rise, fall };
  const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
  let looking: IAutoMovieMotionHumanActionContext = context;
  if (yaw !== undefined) {
    const turn: ReturnType<typeof AutoMovieMotionHumanTrunk.turn> = AutoMovieMotionHumanTrunk.turn(context, {
      ...window, by: { type: "yaw", degrees: yaw },
    });
    if (!turn.success) return withContactWarnings(turn, clock);
    parts.push(turn);
    if (gaze !== undefined)
      looking = AutoMovieMotionHumanAuthoring.over(context, [base, turn.value]);
  }
  if (gaze !== undefined)
    parts.push(AutoMovieMotionHumanLook.at(looking, {
      ...window, target: gaze, recruit: "head",
    }));
  if (tilt !== undefined)
    parts.push(AutoMovieMotionHumanLook.tilt(context, { ...window, roll: tilt }));
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts,
    decisive: "settled",
    interrupts: defineHumanCuts({
      rows: [{ target: "any", window: "anytime", blend: "smooth" }],
    }),
  }), clock);
}
