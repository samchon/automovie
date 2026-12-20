import type { IAutoMovieConstraintError } from "@automovie/interface";

/** Iterative IK needs at least one link between the root and tip. */
export function iterativeIKChainFinding(
  path: string,
  chain: readonly string[],
): IAutoMovieConstraintError | null {
  if (chain.length >= 2) return null;
  return {
    domain: "constraint",
    kind: "range",
    severity: "error",
    path,
    value: chain,
    expected: "At least two chain nodes",
    reason: `world driver iterative IK chain needs at least 2 nodes, but had ${chain.length}`,
    fix: "Supply a root and a tip in the iterative IK chain",
  };
}
