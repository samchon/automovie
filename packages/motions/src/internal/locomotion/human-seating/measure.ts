import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase } from "@automovie/interface";
import { motionManner } from "../../phase-clock/motionManner";

import { seatFloor as humanSeatingSeatFloor } from "./seatFloor";
import { ratio as seatedRatio } from "../../seated-placement/seated-2/ratio";
import { descent as seatedTrajectoryDescent } from "../../seated-placement/seated-trajectory/descent";
import { CONTACT as HUMAN_SEATING_CONTACT } from "./CONTACT";
import { ACROSS as HUMAN_SEATING_ACROSS } from "./ACROSS";
import { CROSS as HUMAN_SEATING_CROSS } from "./CROSS";

/** Natural low-seat timing from the support height and performer. */
export function measure(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSit,
): IAutoMovieMotionHumanBase.ISitMeasure {
  const floor: number = humanSeatingSeatFloor(context);
  const ratio: number = seatedRatio(context.body, props.seat, floor);
  return {
    descent:
      seatedTrajectoryDescent(ratio) *
      motionManner(context, props.manner).tempo,
    contact: HUMAN_SEATING_CONTACT,
    across: HUMAN_SEATING_ACROSS,
    cross: HUMAN_SEATING_CROSS,
  };
}
