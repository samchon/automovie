import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_PATH_FINEST } from "./HUMAN_PATH_FINEST";
import type { IHumanKeyPlacement } from "./IHumanKeyPlacement";

/*
 * The seconds a path's keys stand at, so that the curve the evaluator reads
 * through them stays within its bound: starting from the required ones, one key
 * at the deepest error of each round's reading, until none exceeds the bound
 * (AutoKnots, Vitenti, de Simoni, Penna-Lima and Barroso 2024). Each span is
 * read at its middle and at the middles of its halves, so an error that
 * vanishes at the middle of a symmetric span is seen too. No span is split
 * below the finest, and an error that remains there is refused.
 */
export function placeHumanKeys(props: IHumanKeyPlacement): number[] {
  const times: number[] = [...props.times];
  for (;;) {
    const error: (seconds: number) => number = props.error(times);
    let deepest: number = 1;
    let at: number | undefined;
    for (let i: number = 0; i + 1 < times.length; ++i)
      for (const share of [0.25, 0.5, 0.75]) {
        const seconds: number = times[i]! + (times[i + 1]! - times[i]!) * share;
        const read: number = error(seconds);
        if (read <= deepest) continue;
        deepest = read;
        at = seconds;
      }
    if (at === undefined) return times;
    const placed: number = at;
    const after: number = times.findIndex(
      (time: number): boolean => time > placed,
    );
    if (times[after]! - times[after - 1]! < 2 * HUMAN_PATH_FINEST)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: placed,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the path turns too sharply at ${placed.toFixed(3)} s: its curve misses it by ${deepest.toFixed(2)} of its bound between keys ${(times[after]! - times[after - 1]!).toFixed(3)} s apart`,
        fix: "give the path more time",
      });
    times.splice(
      after,
      0,
      Math.min(
        Math.max(placed, times[after - 1]! + HUMAN_PATH_FINEST),
        times[after]! - HUMAN_PATH_FINEST,
      ),
    );
  }
}
