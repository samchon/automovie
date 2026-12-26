import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { acceptStaged } from "./acceptStaged";

/**
 * The seconds of stated moments as the clock hands them on.
 *
 * The first two are the begin and the end of a staging. `null` stands for a moment that never comes.
 */
export function clockSeconds(...stated: readonly (number | null)[]): readonly number[] {
  const { seconds } = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: stated.map((second) => ({ statement: null, side: "at", second, between: null, shift: 0 })),
    durations: [],
    tolerance: 1e-3,
    events: stated.flatMap((second, moment) => (second === null ? [{ moment, second }] : [])),
    wanted: [],
    cuts: [],
  }));
  return [...seconds];
}
