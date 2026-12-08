import { AutoMovieEngineSwingTwistBasis } from "@automovie/engine";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureAt } from "./prepareHumanBendEnclosureAt";
import { prepareWithin } from "./prepareWithin";

/**
 * The full-turn sinusoid range on `[low, high]` of its parameter.
 * Parameter f: The sinusoid.
 * Returns: The reader of its least and greatest values from the interval's
 * start and end, degrees, the end not before the start.
 */
export function prepareHumanBendEnclosureRange(
  f: IAutoMovieSwivelArcs.ISinusoid,
): (low: number, high: number) => IHumanBendEnclosureInterval {
  const at: (angle: number) => number = prepareHumanBendEnclosureAt(f);
  const amplitude: number = Math.hypot(f.b, f.c);
  const peak: number = Math.atan2(f.c, f.b) * AutoMovieEngineSwingTwistBasis.DEG;
  const peaks: (low: number, high: number) => boolean = prepareWithin(peak);
  const dips: (low: number, high: number) => boolean = prepareWithin(
    peak + 180,
  );
  return (low: number, high: number): IHumanBendEnclosureInterval => {
    const ends: IHumanBendEnclosureInterval = [at(low), at(high)];
    const least: number = Math.min(ends[0], ends[1]);
    const most: number = Math.max(ends[0], ends[1]);
    return amplitude > 0
      ? [
          dips(low, high) ? f.a - amplitude : least,
          peaks(low, high) ? f.a + amplitude : most,
        ]
      : [least, most];
  };
}
