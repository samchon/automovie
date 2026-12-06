import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHeldClock } from "./IHeldClock";
import type { IPause } from "./IPause";

/**
 * The walk's clock held for `hold` seconds at each toe-off.
 * Parameter offs: The walk's toe-offs, ascending, walk seconds.
 * Parameter hold: Seconds the walk waits at each of them.
 */
export function prepareHeldClock(
  offs: readonly number[],
  hold: number,
): IHeldClock {
  // Each pause with the film seconds it begins and ends at and the pause taken
  // before it, the holds added one by one.
  const pauses: IPause[] = [];
  let paused: number = 0;
  for (const off of offs) {
    pauses.push({
      off,
      start: off + paused,
      end: off + paused + hold,
      before: paused,
    });
    paused += hold;
  }
  const total: number = paused;
  const reached: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pauses.length,
      (index: number): number => pauses[index]!.end,
    );
  const passed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      pauses.length,
      (index: number): number => pauses[index]!.off,
    );
  const leaving: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pauses.length,
      (index: number): number => pauses[index]!.off,
    );
  return {
    walk: (t: number): number => {
      const pause: IPause | undefined = pauses[reached(t)];
      if (pause === undefined) return t - total;
      return pause.start <= t ? pause.off : t - pause.before;
    },
    film: (t: number, leave: boolean): number => {
      const count: number = (leave ? leaving : passed)(t);
      return count === 0 ? t : t + (pauses[count - 1]!.before + hold);
    },
  };
}
