import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareSeatTransitionPart } from "../action-preparation/prepareSeatTransitionPart";
import { admitSeatTransitionTimes } from "../assisted-transitions/seat/admitSeatTransitionTimes";
import { admitStationarySeat } from "../assisted-transitions/seat/admitStationarySeat";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { plan as shiftPlan } from "../foot-support/shift/plan";

/**
 * Slide along a fixed seat with both feet planted and the palms on the thighs.
 */
export function baseScoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IScoot<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "seated");
  const { phases, times, side = "right" } = props;
  const seatOff: number = phases.time(times.seatOff);
  const seatContact: number = phases.time(times.seatContact);
  admitSeatTransitionTimes(seatOff, seatContact, phases.end);
  admitStationarySeat(context, phases.end);
  const shifted: IAutoMovieMotionHumanActionPlan = shiftPlan({
    ...context,
    params: { by: side === "left" ? props.by : -props.by, hold: 0 },
  });
  if (shifted.end > phases.end) admitStationarySeat(context, shifted.end);
  return prepareSeatTransitionPart(
    context,
    shifted,
    [
      { name: "seatOff", time: seatOff },
      { name: "seatContact", time: seatContact },
    ],
    phases.end,
  );
}
