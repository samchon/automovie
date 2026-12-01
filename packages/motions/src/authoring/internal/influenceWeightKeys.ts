import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionInfluence } from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * A track's weight keys from an influence: its peak between the ramps and 0
 * at an end a ramp opens or closes. Each ramp lies between two stops and so
 * is the minimum-jerk quintic, as the motion stack weighed an influence
 * (`AutoMovieEngineMotionStack.weight`, Flash and Hogan 1985). Ramps longer
 * than the window are shortened, the fall after the rise, so the keys'
 * times never decrease. Full weight needs no keys, so none are given.
 */
export function influenceWeightKeys(
  influence: IAutoMovieMotionInfluence,
): Pick<IHumanTrackKeys, "weight"> {
  if (influence.rise === 0 && influence.fall === 0 && influence.peak === 1)
    return {};
  const span: number = influence.to - influence.from;
  const rise: number = Math.min(influence.rise, span);
  const fall: number = Math.min(influence.fall, span - rise);
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    {
      type: "stop",
      time: influence.from,
      value: rise > 0 ? 0 : influence.peak,
    },
    { type: "stop", time: influence.from + rise, value: influence.peak },
    { type: "stop", time: influence.to - fall, value: influence.peak },
    { type: "stop", time: influence.to, value: fall > 0 ? 0 : influence.peak },
  ];
  return {
    weight: keys.filter(
      (key: AutoMovieEngineMotionKeyCurve.IKey, i: number): boolean =>
        i === 0 || key.time > keys[i - 1]!.time,
    ),
  };
}
