import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STAND_SECONDS } from "../locomotion/STAND_SECONDS";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";

/**
 * Stand quietly for `hold` seconds (1.5 when absent): both feet planted
 * where the entry left them (or landed beside each other from the air), the
 * pelvis settling over them in up to 0.5 s, the free arms hanging relaxed
 * and the body swaying a few millimetres. Existing held props stay in grip.
 */
export function everydayStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPrepared {
  const { hold = STAND_SECONDS, sway, on } = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
  const settle: IAutoMovieMotionHumanPhases.IFittedDuration =
    AutoMovieMotionHumanPhases.fit(hold, STAND_SETTLE);
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "settling" | "settled" | "end"
  > = AutoMovieMotionHumanPhases.sequence<"settling" | "settled">(context, {
    phases: [
      { name: "settling", length: settle.opening, fixed: true, event: false },
      { name: "settled", length: settle.remaining, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    // Every action can cut into the stand at any point in its duration.
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    // Parts a simultaneous action can move while the stance holds.
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
    phases,
    base: AutoMovieMotionHumanBase.stand(context, {
      phases,
      side,
      ...(sway === undefined ? {} : { sway }),
      ...(on === undefined ? {} : { on: on.prop }),
    }),
    parts: [],
  });
}
