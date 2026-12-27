import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingStretch } from "./ITimingStretch";
import type { PathLimitKind } from "./PathLimitKind";
import { changeWay } from "./changeWay";
import { refuseEndSpeed } from "./refuseEndSpeed";
import { refusePath } from "./refusePath";
import { refuseShortWay } from "./refuseShortWay";
import { refuseStill } from "./refuseStill";
import { sayLimit } from "./sayLimit";
import { straightProfile } from "./straightProfile";

/**
 * The fastest profile under constant limits: gain, full speed, braking.
 *
 * The greatest squared rate is that at which a gain from the begin and a braking to the
 * end meet, or that of the limit when it is lower.
 *
 * @param unit Slope of the curve that is named when a way is too short.
 * @reference [Ruckig](https://github.com/pantor/ruckig): trapezoidal and triangular acceleration-limited speed profiles.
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
  if (greatest > speed * (1 +
    DURATION_CLOSENESS))
    return refuseEndSpeed(along, limits, { from, to, start, end });
  const length: number = to - from;
  // Without a gain and a loss of speed only the speed that is there goes on.
  const startSquared = start * start;
  const endSquared = end * end;
  const meets: number = gain + braking > 0
    ? (2 * gain * braking * length + braking * startSquared + gain * endSquared) / (gain + braking)
    : Math.min(startSquared, endSquared);
  const peak: number = Math.min((speed * speed), meets);
  const least = greatest * (1 - DURATION_CLOSENESS);
  if (peak < least * least) {
    const slows: boolean = start > end;
    const needed: number = Math.abs(startSquared - endSquared) /
      (2 *
      (slows ? braking : gain));
    return refuseShortWay(
      along,
      slows
        ? { track: brakingTrack, by: "braking" }
        : { track: gainTrack, by: "acceleration" },
      needed / length,
    );
  }
  if (peak === 0) {
    const [track, by]: readonly [number, PathLimitKind] =
      speed === 0
        ? [speedTrack, "speed"]
        : gain === 0
          ? [gainTrack, "acceleration"]
          : [brakingTrack, "braking"];
    return refuseStill(
      `${sayLimit(along, track, by)} is 0 and holds the way where it is.`,
    );
  }
  const top: number = Math.max(peak, (greatest * greatest));
  return {
    success: true,
    value: straightProfile(
      [
        from,
        from + changeWay(startSquared, top, gain),
        to - changeWay(endSquared, top, braking),
        to,
      ],
      [startSquared, top, top, endSquared],
      [
        { track: gainTrack, by: "acceleration" },
        speedTrack >= 0 && (speed * speed) <= top
          ? { track: speedTrack, by: "speed" }
          : null,
        { track: brakingTrack, by: "braking" },
      ],
    ),
  };
}
