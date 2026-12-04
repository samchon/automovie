import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanFrailWalk,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";
import { WALK_FOOT_CLEARANCE } from "../walk-foot-contacts/WALK_FOOT_CLEARANCE";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";
import { WALK_LEAN } from "../../compose/locomotion/WALK_LEAN";
import { WALK_STEPS_WIDTH } from "../../compose/locomotion/WALK_STEPS_WIDTH";
import { planHumanGait } from "../../compose/locomotion/planHumanGait";
import { walkCuts } from "../../compose/locomotion/walkCuts";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FRAIL_WALK_SEVERITY } from "./HUMAN_FRAIL_WALK_SEVERITY";
import { HUMAN_FRAIL_WALK_FROUDE } from "./HUMAN_FRAIL_WALK_FROUDE";
import { HUMAN_FRAIL_WALK_STEP } from "./HUMAN_FRAIL_WALK_STEP";
import { HUMAN_FRAIL_WALK_LIFT } from "./HUMAN_FRAIL_WALK_LIFT";
import { HUMAN_FRAIL_WALK_ARMS } from "./HUMAN_FRAIL_WALK_ARMS";
import { HUMAN_FRAIL_WALK_LEAN } from "./HUMAN_FRAIL_WALK_LEAN";
import { HUMAN_FRAIL_WALK_WIDTH } from "./HUMAN_FRAIL_WALK_WIDTH";
import { HUMAN_FRAIL_WALK_SWING } from "./HUMAN_FRAIL_WALK_SWING";
import { HUMAN_FRAIL_WALK_CLEARANCE } from "./HUMAN_FRAIL_WALK_CLEARANCE";

/**
 * Walks to a floor point with shorter steps and longer double support.
 *
 * `severity` is a share in [0, 1], default 0.5. At 0 the gait is the
 * ordinary walk. At 1 it is a slow shuffle with wider steps, less toe
 * clearance and less arm swing. The gait keeps its destination in world
 * metres. Skill and seed vary its step times. The law refuses a severity
 * outside [0, 1].
 */
export const humanFrailWalkFrailWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFrailWalk> =
  {
    name: "frailWalk",
    interrupts: walkCuts,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFrailWalk>,
    ): IAutoMovieMotionHumanActionPlan => {
      const s: number = AutoMovieMotionHumanRefusal.Bound.within(
        "severity",
        context.params.severity ?? HUMAN_FRAIL_WALK_SEVERITY,
        0,
        1,
        "1",
      );
      function toward(ordinary: number, frail: number): number {
        return ordinary + (frail - ordinary) * s;
      }
      const base: IAutoMovieMotionHumanWalkGait = walkWalking(
        toward(WALK_FROUDE.normal, HUMAN_FRAIL_WALK_FROUDE),
      );
      const step: number = toward(1, HUMAN_FRAIL_WALK_STEP);
      const gait: IAutoMovieMotionHumanWalkGait = {
        ...base,
        step: (fr: number): number => base.step(fr) * step,
        lift: base.lift * toward(1, HUMAN_FRAIL_WALK_LIFT),
        arms: {
          ...base.arms,
          shoulder: base.arms.shoulder * toward(1, HUMAN_FRAIL_WALK_ARMS),
          swing: base.arms.swing * toward(1, HUMAN_FRAIL_WALK_ARMS),
        },
        lean: toward(WALK_LEAN, HUMAN_FRAIL_WALK_LEAN),
        width: toward(WALK_STEPS_WIDTH, HUMAN_FRAIL_WALK_WIDTH),
        swing: toward(base.swing, HUMAN_FRAIL_WALK_SWING),
        toeClearance: toward(WALK_FOOT_CLEARANCE, HUMAN_FRAIL_WALK_CLEARANCE),
        turn: step,
      };
      const params: IAutoMovieMotionHumanWalkParams = {
        to: context.params.to,
        ...(context.params.via === undefined
          ? {}
          : { via: context.params.via }),
        ...(context.params.face === undefined
          ? {}
          : { face: context.params.face }),
        ...(context.params.manner === undefined
          ? {}
          : { manner: context.params.manner }),
      };
      return planHumanGait({ ...context, params }, { gait });
    },
  };
