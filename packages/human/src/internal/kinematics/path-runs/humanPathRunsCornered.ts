import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsRounded } from "./humanPathRunsRounded";

/**
 * The material map whose move is each run's own ratio, piecewise linear in the reference's stations with every corner rounded over
 * its window (`rounded`). Unlike `smooth` it solves no ratio across the windows, so a run whose ends do not move keeps every station
 * exactly outside its windows; the price is that a corner's station lands within its window's rounding of its run end (at most
 * `w |k_i - k_(i-1)| / 2` off). Equal runs return the shared identity.
 *
 * @param from The reference run ends, mm, increasing.
 * @param to The person's run ends, mm, increasing.
 * @param halves The half window of each interior run end, mm.
 * @returns The map.
 */
export function humanPathRunsCornered(
  from: AutoMovieHumanPathRuns.IRuns,
  to: AutoMovieHumanPathRuns.IRuns,
  halves: readonly number[],
): AutoMovieHumanPathRuns.IMap {
  const n: number = from.length - 1;
  if (n < 1 || from.length !== to.length || halves.length !== n - 1)
    throw new Error("cornered material map needs matching run ends and one window per interior end");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k])))
    return humanPathRunsIdentity;
  const moves: number[] = from.slice(1).map(
    (s: number, i: number): number => (to[i + 1]! - to[i]!) / (s - from[i]!) - 1,
  );
  if (!moves.every((g: number): boolean => g > -1))
    throw new Error("cornered material map is not monotone: a run's ratio is not positive");
  function jet(s: number): [number, number, number] {
    const out: [number, number, number] = [
      s + to[0]! - from[0]! + moves[0]! * (s - from[0]!),
      1 + moves[0]!,
      0,
    ];
    for (let i: number = 1; i < n; ++i) {
      const r: [number, number, number] = humanPathRunsRounded(
        s,
        from[i]!,
        halves[i - 1]!,
      );
      const g: number = moves[i]! - moves[i - 1]!;
      out[0] += g * r[0];
      out[1] += g * r[1];
      out[2] += g * r[2];
    }
    return out;
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}
