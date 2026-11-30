import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { StandData } from "../compose/locomotion/StandData";
import { HumanBound } from "../law/internal/HumanBound";

/**
 * Quiet standing for `hold` seconds (1.5 when absent): both feet planted where
 * the entry left them (or landed beside each other from the air), the pelvis
 * settling over them in the first 0.5 s, the arms hanging relaxed and the
 * body swaying a few millimetres (`AutoMovieMotionHumanBase.stand`).
 *
 * Use it between actions that move the body, or to hold a performer still in
 * a shot. To stand while doing something with the arms or head, give that
 * action instead: it is performed on a standing base already.
 *
 * Parameters: `hold`, seconds, positive; `sway`, the sway's RMS in metres
 * (0 stands still; skill-scaled 3 to 4.8 mm when absent); `on`, the prop stood
 * on, whose motion carries the stance.
 *
 * Events: `settled` once the pelvis has settled over the feet.
 *
 * Cuts: any action may cut a stand at any instant.
 *
 * Refusals: `parameter` on `hold` (not positive) or `sway` (negative); `base`
 * when the body was entered neither standing nor from the air, or from too
 * high above the floor to land.
 *
 * @example
 *   // Walk two metres ahead, then stand still for two seconds.
 *   AutoMovieMotionHumanChain.subject("anna")
 *     .walk({ to: { x: 0, y: 0, z: 2 } })
 *     .stand({ hold: 2 });
 */
export const stand: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStand.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "stand",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    // Quiet standing lets an overlay take the arms, the hands, the head and
    // the trunk's turn.
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm", "trunkTurn"],
    plan: act,
  });

/*
 * The stand's seconds when the author gives none (provisional).
 */
const SECONDS: number = 1.5;

/*
 * The stand's act: the settle and the quiet hold after it, on the standing
 * base.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const { hold = SECONDS, sway, on } = context.params;
  HumanBound.above("hold", hold, 0, "s");
  const settle: number = Math.min(StandData.SETTLE, hold);
  const phases: IAutoMovieMotionHumanPhases<StandInstant> =
    AutoMovieMotionHumanPhases.sequence<StandPhase>(context, {
      phases: [
        { name: "settling", length: settle, fixed: true, event: false },
        { name: "settled", length: hold - settle, fixed: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, {
      phases,
      ...(sway === undefined ? {} : { sway }),
      ...(on === undefined ? {} : { on: on.prop }),
    }),
    parts: [],
  };
}

/*
 * The stand's phases.
 */
type StandPhase = "settling" | "settled";

/*
 * The stand's instants.
 */
type StandInstant = StandPhase | "start" | "end";
