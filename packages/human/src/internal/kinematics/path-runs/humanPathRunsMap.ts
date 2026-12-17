import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsPlace } from "./humanPathRunsPlace";

/**
 * The material map from one path's runs to another's: each station keeps its run and its tau. Equal runs return the identity, which
 * gives back its input bit for bit, so a person at the reference's lengths keeps every reference station exactly.
 */
export function humanPathRunsMap(
  from: AutoMovieHumanPathRuns.IRuns,
  to: AutoMovieHumanPathRuns.IRuns,
): (
  s: number,
) => number {
  if (from.length < 2 || from.length !== to.length)
    throw new Error("material map needs matching run ends");
  for (const runs of [from, to])
    if (
      !runs.every((s: number, k: number): boolean => k === 0 || s > runs[k - 1]!)
    )
      throw new Error("material map run ends must be increasing");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k])))
    return humanPathRunsIdentity;
  const a: number[] = [...from];
  const b: number[] = [...to];
  return (s: number): number => {
    const { run, tau } = humanPathRunsPlace(s, a);
    return b[run]! + tau * (b[run + 1]! - b[run]!);
  };
}
