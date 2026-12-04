import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { RUN_GAITS } from "../../compose/locomotion/RUN_GAITS";
import { HumanGaitCounted } from "./HumanGaitCounted";
import { HumanGaitDistance } from "./HumanGaitDistance";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_GAIT_DOUBLE } from "./HUMAN_GAIT_DOUBLE";
import { HUMAN_GAIT_MARCH } from "./HUMAN_GAIT_MARCH";

/*
 * Double time: the drill step at 180 a minute, run as a jog that keeps the
 * count.
 */
export const humanGaitDoubleTime: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled(
    "doubleTime",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
    ): IAutoMovieMotionHumanWalkGait => {
      const l: number = context.body.measure.hipHeight;

      // As the march: the nearest whole number of drill steps, taken at the
      // cadence.
      const way: number = HumanGaitDistance(context);
      const step: number = HumanGaitCounted(
        way,
        Math.max(2, Math.round(way / HUMAN_GAIT_DOUBLE.step)),
      );
      const speed: number = (step * HUMAN_GAIT_DOUBLE.cadence) / 60;
      return {
        ...RUN_GAITS.jog,
        froude: (speed * speed) / (AutoMovieEngineGravity.STANDARD * l),
        step: (): number => step / l,
        unevenness: HUMAN_GAIT_MARCH.unevenness,
        called: true,
      };
    },
  );
