import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingStretch } from "./ITimingStretch";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { straightProfile } from "./straightProfile";

/**
 * The fastest profile under constant limits: gain, full speed, braking.
 *
 * The greatest squared rate is that at which a gain from the begin and a braking to the
 * end meet, or that of the limit when it is lower.
 *
 * @param unit Slope of the curve that is named when a way is too short.
 * @reference Ruckig 14c9814f, src/ruckig/position_second_step1.cpp, `time_acc0` and `time_none`: the profile with and without a stretch at full speed. Departure: written over the way in place of the time, with unequal gain and braking.
 */
export function fastStraight(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  limits: IStraightLimits,
  { from, to, start, end }: ITimingStretch,
): IAutoMovieStagingResult<ITimingProfile> {
  const { speed, speedTrack, gain, gainTrack, braking, brakingTrack }: IStraightLimits = limits;
  if (gain === Infinity || braking === Infinity)
    return refusePath({
      kind: "missing",
      value: null,
      expected: "A greatest gain and a greatest loss of speed for what moves along the way",
      reason: `As fast as the limits allow would be a jump of the speed, because nothing bounds its ${gain === Infinity ? "gain" : "loss"}.`,
      fix: "State the greatest acceleration in the pace or in the rig, or state another pace.",
    });
  const greatest: number = Math.max(start, end);
  if (greatest > speed * (1 + SPEED_ROUNDING))
    return refusePath({
      kind: "missed",
      value: greatest,
      expected: `A change of the parameter of at most ${speed} per second at both ends`,
      reason: `The speed at the ${start > end ? "begin" : "end"} is ${Number((greatest / speed).toPrecision(6))} times ${sayLimit(along, speedTrack, "speed")}.`,
      fix: "State a lower speed there or a greater limit.",
    });
  const length: number = to - from;
  const peak: number = Math.min(
    speed ** 2,
    (2 * gain * braking * length + braking * start ** 2 + gain * end ** 2) / (gain + braking),
  );
  if (peak < (greatest * (1 - SPEED_ROUNDING)) ** 2) {
    const slows: boolean = start > end;
    const needed: number = Math.abs(start ** 2 - end ** 2) / (2 * (slows ? braking : gain));
    return refusePath({
      kind: "missed",
      value: needed / length,
      expected: "A way that is long enough to change the speed from the begin to the end",
      reason: `${sayLimit(along, slows ? brakingTrack : gainTrack, slows ? "braking" : "acceleration")} needs ${Number((needed / length).toPrecision(6))} times this way to change the speed from the one at the begin to the one at the end.`,
      fix: "State a longer way, closer speeds at both ends or a greater limit.",
    });
  }
  const top: number = Math.max(peak, greatest ** 2);
  return {
    success: true,
    value: straightProfile(
      [from, from + (top - start ** 2) / (2 * gain), to - (top - end ** 2) / (2 * braking), to],
      [start ** 2, top, top, end ** 2],
      [
        { track: gainTrack, by: "acceleration" },
        speedTrack >= 0 && speed ** 2 <= top ? { track: speedTrack, by: "speed" } : null,
        { track: brakingTrack, by: "braking" },
      ],
    ),
  };
}
