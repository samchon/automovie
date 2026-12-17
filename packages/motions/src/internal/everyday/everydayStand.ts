import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { STAND_SECONDS } from "../locomotion/STAND_SECONDS";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareEverydayStand } from "./prepareEverydayStand";

/**
 * Stand quietly for `hold` seconds (1.5 when absent): both feet planted
 * where the entry left them (or landed beside each other from the air), the
 * pelvis settling over them in up to 0.5 s, the free arms hanging relaxed
 * and the body swaying a few millimetres. Existing held props stay in grip.
 */
export function everydayStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { hold = STAND_SECONDS, sway, on }: IAutoMovieMotionHumanStand.IParams = context.params;
  const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    hold,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    },
  );
  if (!duration.success) return duration;
  const settle: IAutoMovieMotionHumanPhases.IFittedDuration =
    AutoMovieMotionHumanPhases.fit(hold, STAND_SETTLE);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"settling" | "settled">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "settling", length: settle.opening, fixed: true, event: false },
        { name: "settled", length: settle.remaining, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  return withContactWarnings(prepareEverydayStand(context, {
    clocks: [phases],
    operands: [
      {
        type: "stand",
        // The stood-on prop is read only when the stand binds.
        get props(): IAutoMovieMotionHumanPartStand<"start" | "settling" | "settled" | "end">["props"] {
          return {
            side,
            ...(sway === undefined ? {} : { sway }),
            ...(on === undefined ? {} : { on: on.prop }),
          };
        },
      },
    ],
    yields: UPPER_BODY_YIELDS,
    // Every action can cut into the stand at any point in its duration.
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      };
    },
  }), clock);
}
