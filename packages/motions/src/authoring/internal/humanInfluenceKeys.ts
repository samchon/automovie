import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionInfluence } from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * A window's influence as a track's window and weight keys: stop keys at the
 * window's ends (0) and at the ramps' ends (the peak), so each ramp between
 * two stops is the minimum-jerk quintic the influence states (Flash and Hogan
 * 1985), as `prepareHumanCurve` prepares a segment between two stops.
 *
 * A ramp of no length steps at its end: the track's window itself starts or
 * stops there, so the key at the window's end holds the peak. Ramps that meet
 * share their peak key. A full window, peak 1 and no ramp, has no weight.
 */
export function humanInfluenceKeys(
  influence: IAutoMovieMotionInfluence,
): IHumanTrackKeys {
  const { from, to, rise, fall, peak } = influence;
  if (peak === 1 && rise === 0 && fall === 0) return { from, to };
  const times: number[] = [];
  const values: number[] = [];
  function key(time: number, value: number): void {
    if (times.length !== 0 && time <= times[times.length - 1]!) return;
    times.push(time);
    values.push(value);
  }
  if (rise > 0) key(from, 0);
  key(from + rise, peak);
  key(to - fall, peak);
  if (fall > 0) key(to, 0);
  return {
    from,
    to,
    weight: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "stop",
        time,
        value: values[i]!,
      }),
    ),
  };
}
