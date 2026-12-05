import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBicycleEffort,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_RIDE_TAKE } from "../rider-placement/riding/HumanRide";

/**
 * A bicycle effort's timeline: the rider rises off the seat no sooner than the
 * ride's take (`HumanRide.TAKE`), stands up after it, lowers no sooner than
 * standing, and sits again between lowering and the end; the rise lifts the
 * body some height. Cues: `seatOff`, `standing`, `lower` and `seatOn`.
 * Parameter params: The effort's seconds, instants and lift.
 * Returns: The effort's cues.
 * When the instants are out of order or out of the
 * effort, or the lift has no height.
 */
export function humanBicycleEffortTimeline(
  params: Pick<
    IAutoMovieMotionHumanBicycleEffort,
    "duration" | "seatOff" | "up" | "lower" | "seatOn" | "lift"
  >,
): IAutoMovieMotionEvent[] {
  const { duration, seatOff, up, lower, seatOn, lift } = params;
  AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    duration,
    HUMAN_RIDE_TAKE,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.least(
    "seatOff",
    seatOff,
    HUMAN_RIDE_TAKE,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.above("up", up, seatOff, "s");
  AutoMovieMotionHumanRefusal.Bound.least("lower", lower, up, "s");
  AutoMovieMotionHumanRefusal.Bound.within(
    "seatOn",
    seatOn,
    lower,
    duration,
    "s",
    "minimum",
  );
  AutoMovieMotionHumanRefusal.Bound.above("lift", lift, 0, "m");
  return [
    { name: "seatOff", time: seatOff },
    { name: "standing", time: up },
    { name: "lower", time: lower },
    { name: "seatOn", time: seatOn },
  ];
}
