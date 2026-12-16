import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareSeatTransitionPart } from "../action-preparation/prepareSeatTransitionPart";
import { admitSeatTransitionTimes } from "../assisted-transitions/seat/admitSeatTransitionTimes";
import { admitStationarySeat } from "../assisted-transitions/seat/admitStationarySeat";
import { admitExpectedHumanBase } from "../entry-support/admitExpectedHumanBase";
import { UNWEIGHT as SHIFT_UNWEIGHT } from "../foot-support/shift/UNWEIGHT";
import { plan as shiftPlan } from "../foot-support/shift/plan";
import { slideSeconds } from "../foot-support/shift/slideSeconds";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/**
 * Slide along a fixed seat with both feet planted and the palms on the thighs.
 * The slide unweights in its own seconds up to `seatOff` and settles in them
 * after `seatContact`. Earlier time holds the entry, and any time left before
 * the end holds the seat still.
 */
export function baseScoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IScoot<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const entry: ReturnType<typeof admitExpectedHumanBase> = admitExpectedHumanBase(
    context,
    "seated",
  );
  if (!entry.success) return entry;
  const { phases, times, side = "right" } = props;
  const seatOff: number = phases.time(times.seatOff);
  const seatContact: number = phases.time(times.seatContact);
  const timed = admitSeatTransitionTimes(seatOff, seatContact, phases.end);
  if (!timed.success) return timed;
  const supports = admitStationarySeat(context, phases.end);
  if (!supports.success) return supports;
  const settle: number = SHIFT_UNWEIGHT * slideSeconds(props.by);
  const planned = shiftPlan({
    ...context,
    params: {
      by: side === "left" ? props.by : -props.by,
      hold: Math.max(0, phases.end - seatContact - settle),
    },
  });
  if (!planned.success) return planned;
  const shifted = planned.value;
  if (shifted.end > phases.end) {
    const extended = admitStationarySeat(context, shifted.end);
    if (!extended.success) return extended;
  }
  const transition: ReturnType<typeof prepareSeatTransitionPart> = prepareSeatTransitionPart(
    context,
    shifted,
    [
      { name: "seatOff", time: seatOff },
      { name: "seatContact", time: seatContact },
    ],
    phases.end,
    { lead: true, settle },
  );
  return withContactWarnings(transition, planned);
}
