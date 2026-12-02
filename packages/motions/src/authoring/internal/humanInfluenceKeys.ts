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
  const { start: start, end: end, rise, fall, peak } = influence;
  if (peak === 1 && rise === 0 && fall === 0) return { from: start, to: end };
  const keys: readonly AutoMovieEngineMotionKeyCurve.IKey[] = [
    ...(rise > 0 ? [{ type: "stop" as const, time: start, value: 0 }] : []),
    { type: "stop" as const, time: start + rise, value: peak },
    { type: "stop" as const, time: end - fall, value: peak },
    ...(fall > 0 ? [{ type: "stop" as const, time: end, value: 0 }] : []),
  ];
  return {
    from: start,
    to: end,
    // A key no later than the one kept before it falls away.
    weight: keys.reduce(
      (
        kept: AutoMovieEngineMotionKeyCurve.IKey[],
        key: AutoMovieEngineMotionKeyCurve.IKey,
      ): AutoMovieEngineMotionKeyCurve.IKey[] =>
        kept.length !== 0 && key.time <= kept[kept.length - 1]!.time
          ? kept
          : [...kept, key],
      [],
    ),
  };
}
