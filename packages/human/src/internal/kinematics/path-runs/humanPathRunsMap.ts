import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsPlace } from "./humanPathRunsPlace";

/**
 * The material map from one path's runs to another's: each station keeps its run and its tau. Equal runs return the identity, which
 * gives back its input bit for bit, so a person at the reference's lengths keeps every reference station exactly.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Piecewise-linear by run, the limb law's accepted station law (#3151 step 2): a segment's length moves its far joint and the knots of its run follow by tau.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One closure over the two run arrays.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Unequal run counts and non-increasing runs are refused; no clamp or extrapolation policy other than the end runs' own linear maps.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear admission; each read is linear in the run count.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The identity case returns one shared identity closure instead of a reconstruction.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains copies of the two run arrays only.
 */
export function humanPathRunsMap(from: AutoMovieHumanPathRuns.IRuns, to: AutoMovieHumanPathRuns.IRuns): (s: number) => number {
  if (from.length < 2 || from.length !== to.length)
    throw new Error("material map needs matching run ends");
  for (const runs of [from, to])
    if (!runs.every((s: number, k: number): boolean => k === 0 || s > runs[k - 1]!))
      throw new Error("material map run ends must be increasing");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k]))) return humanPathRunsIdentity;
  const a: number[] = [...from];
  const b: number[] = [...to];
  return (s: number): number => {
    const { run, tau } = humanPathRunsPlace(s, a);
    return b[run]! + tau * (b[run + 1]! - b[run]!);
  };
}
