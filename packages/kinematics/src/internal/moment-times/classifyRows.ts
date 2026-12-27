import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentRow } from "./IMomentRow";
import { wishSeconds } from "./wishSeconds";

/**
 * What each duration asks, and in which turn its wish is met.
 *
 * First comes what somebody wants. Then a movement that only a limit bounds becomes as
 * short as it may. Then a moment that is counted back from a later one stands as close
 * before it as it may, because "at least one second before" does not mean "at the
 * begin". A duration of a moment that never comes asks nothing.
 */
export function classifyRows(
  { durations, wanted, tolerance }: Pick<AutoMovieKinematicsMomentTimes.IProps, "durations" | "wanted" | "tolerance">,
  ground: IMomentGround,
  { never, asks }: IMomentAsking,
): readonly IMomentRow[] {
  const seconds: ReadonlyMap<number, number> = new Map(
    wanted.map((entry): [number, number] => [entry.duration, entry.seconds]),
  );
  const rows: IMomentRow[] = [];
  durations.forEach(
    (duration: IAutoMovieResolvedDuration, index: number): void => {
      const { from, to, least, most, limit } = duration;
      if (!asks[index] || never[from] || never[to]) return;
      const own: boolean = ground.own[index];
      const stated: number | null = wishSeconds(
        duration.prefers,
        seconds.get(index),
      );
      const layer: number = stated !== null
        ? 1
        : limit !== null && least > -Infinity
          ? 3
          : own && most <= 0
            ? 4
            : 0;
      const wish: number = stated !== null ? stated : layer === 4 ? most : least;
      const target: number = Math.min(most, Math.max(least, wish));
      rows.push({
        duration: index,
        from,
        to,
        least,
        most,
        own,
        layer,
        wish,
        target,
        weight: Math.max(Math.abs(target), tolerance),
      });
    },
  );
  return rows;
}
