import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";

/**
 * The twice differentiable material map from one path's runs to another's. Each run has one ratio; across the window `[J - h, J + h]`
 * of an interior run end `J` the ratio turns from the run before to the run after by the quintic smoothstep, so the map's first and
 * second derivatives are continuous everywhere. The ratios are solved so every run end goes to its run end exactly: run `i` of length
 * `L` holds its own ratio `k_i` and loses `5 h / 32` of the difference to each neighbour across each of its windows,
 * `L' = k_i L + (k_(i-1) - k_i) 5 h_i / 32 + (k_(i+1) - k_i) 5 h_(i+1) / 32`, a tridiagonal system. A knot inside a window is carried by
 * the blended map, not by its run's tau alone; outside the windows the map is its run's linear carry at the solved ratio. Equal runs
 * return the shared identity.
 *
 * @param from The reference run ends, mm.
 * @param to The person's run ends, mm.
 * @param halves The half length of each interior run end's window on the reference path, mm: the turn's own half length.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The derivative is the two run ratios blended by `10 t^3 - 15 t^4 + 6 t^5`, whose first two derivatives vanish at both window ends; its integral is closed form, and the ratios follow from the run lengths by the Thomas sweep.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One solve at creation; each read finds its run or window and evaluates one polynomial.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Overlapping windows, mismatched runs and a nonpositive solved ratio (a map that would not be monotone) are refused; nothing is clamped.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear solve in the run count; constant work per read after a linear run search.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Equal runs share one identity; otherwise the solved ratios serve value and jet.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains the two run arrays, the halves and the ratios.
 */
export function humanPathRunsSmooth(from: AutoMovieHumanPathRuns.IRuns, to: AutoMovieHumanPathRuns.IRuns, halves: readonly number[]): AutoMovieHumanPathRuns.IMap {
  const n: number = from.length - 1;
  if (n < 1 || from.length !== to.length || halves.length !== n - 1) throw new Error("smooth material map needs matching run ends and one window per interior end");
  for (const runs of [from, to])
    if (!runs.every((s: number, k: number): boolean => k === 0 || s > runs[k - 1]!))
      throw new Error("smooth material map run ends must be increasing");
  if (!halves.every((h: number): boolean => h >= 0)) throw new Error("smooth material map windows must be nonnegative");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k]))) return humanPathRunsIdentity;

  // The window of interior end i (between runs i - 1 and i) has half length h[i]; h[0] and h[n] are the path's ends, without one.
  const h: number[] = [0, ...halves, 0];
  const L: number[] = from.slice(1).map(
    (s: number, i: number): number => s - from[i]!,
  );
  for (let i: number = 0; i < n; ++i) if (h[i]! + h[i + 1]! > L[i]!) throw new Error("smooth material map windows overlap in run " + i);

  // Tridiagonal rows: lower k_(i-1), diagonal k_i, upper k_(i+1) = the person's run length.
  const lower: number[] = L.map(
    (_: number, i: number): number => SHARE * h[i]!,
  );
  const upper: number[] = L.map(
    (_: number, i: number): number => SHARE * h[i + 1]!,
  );
  const diagonal: number[] = L.map(
    (length: number, i: number): number => length - lower[i]! - upper[i]!,
  );
  const k: number[] = to.slice(1).map(
    (s: number, i: number): number => s - to[i]!,
  );
  for (let i: number = 1; i < n; ++i) {
    const f: number = lower[i]! / diagonal[i - 1]!;
    diagonal[i] = diagonal[i]! - f * upper[i - 1]!;
    k[i] = k[i]! - f * k[i - 1]!;
  }
  for (let i: number = n - 1; i >= 0; --i) k[i] = (k[i]! - (i + 1 < n ? upper[i]! * k[i + 1]! : 0)) / diagonal[i]!;
  if (!k.every((ratio: number): boolean => Math.abs(ratio) !== Infinity && ratio > 0)) throw new Error("smooth material map is not monotone: a run's solved ratio is not positive");
  const a: number[] = [...from];
  const b: number[] = [...to];
  function jet(s: number): [number, number, number] {
    let run: number = 0;
    while (run < n - 1 && s > a[run + 1]!) ++run;

    // The window at this run's start or end, when the station lies in one.
    const end: number = s - a[run]! < h[run]!
      ? run
      : a[run + 1]! - s < h[run + 1]!
        ? run + 1
        : -1;
    if (end < 1 || end > n - 1) return [b[run]! + k[run]! * (s - a[run]!) + (run > 0 ? SHARE * h[run]! * (k[run - 1]! - k[run]!) : 0), k[run]!, 0];
    const w: number = h[end]!;
    const t: number = (s - a[end]! + w) / (2 * w);
    const [before, after]: [number, number] = [k[end - 1]!, k[end]!];
    const blend: number = t * t * t * (10 + t * (-15 + 6 * t));
    return [
      b[end]! + before * (s - a[end]!) + (after - before) * 2 * w * (lift(t) - lift(0.5)),
      before + (after - before) * blend,
      ((after - before) * 30 * t * t * (1 - t) * (1 - t)) / (2 * w),
    ];
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}

/**
 * The quintic smoothstep's integral from 0: `5 t^4 / 2 - 3 t^5 + t^6`, which is 5/64 at a half and 1/2 at one.
 */
function lift(t: number): number {
  return t * t * t * t * (2.5 + t * (-3 + t));
}

/**
 * Half of a turn window's blend that falls on the far side of its joint, as a share of the window's half length: 5/32.
 */
const SHARE: number = 5 / 32;
