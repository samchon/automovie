import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_PATH_FINEST } from "../../internal/action-preparation/HUMAN_PATH_FINEST";
import type { IHumanKeyPlacement } from "../../internal/prepared-tracks/IHumanKeyPlacement";

/*
 * The seconds a path's keys stand at, so that the curve the evaluator reads
 * through them stays within its bound. Starting at the required keys, refine
 * all failing intervals against the same fit before building the next one
 * (AutoKnots, Vitenti, de Simoni, Penna-Lima and Barroso 2024, §2.2).
 * Use the deepest of the middle and two quarter points in each interval. The
 * quarter points also catch errors that vanish at the symmetric midpoint.
 * Refuse when the deepest remaining error cannot be split at film resolution.
 */
export function placeHumanKeys(props: IHumanKeyPlacement): number[] {
  let times: number[] = [...props.times];
  for (;;) {
    const error: (t: number) => number = props.error(times);
    const next: number[] = [times[0]!];
    let deepest: number = 1;
    let blocked: { time: number; span: number } | undefined;
    for (let i: number = 1; i < times.length; ++i) {
      const start: number = times[i - 1]!;
      const end: number = times[i]!;
      const span: number = end - start;
      let worst: number = 1;
      let placed: number | undefined;
      for (const u of [0.25, 0.5, 0.75]) {
        const t: number = start + span * u;
        const read: number = error(t);
        if (read <= worst) continue;
        worst = Number.isNaN(read) ? Infinity : read;
        placed = t;
      }
      if (placed !== undefined) {
        const canSplit: boolean = span >= 2 * HUMAN_PATH_FINEST;
        if (worst > deepest) {
          deepest = worst;
          blocked = canSplit ? undefined : { time: placed, span };
        }
        if (canSplit)
          next.push(
            Math.min(
              Math.max(placed, start + HUMAN_PATH_FINEST),
              end - HUMAN_PATH_FINEST,
            ),
          );
      }
      next.push(end);
    }
    if (blocked !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: blocked.time,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the path turns too sharply at ${blocked.time.toFixed(3)} s: its curve misses it by ${deepest.toFixed(2)} of its bound between keys ${blocked.span.toFixed(3)} s apart`,
        fix: "give the path more time",
      });
    if (next.length <= times.length) return times;
    times = next;
  }
}
