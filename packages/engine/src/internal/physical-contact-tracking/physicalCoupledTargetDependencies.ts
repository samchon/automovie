import type { CoupledTargetDependenciesMember } from "./CoupledTargetDependenciesMember";
import { prepareAdjustableAncestry } from "./prepareAdjustableAncestry";

/**
 * Check that one group forms a reciprocal dependency through receivers that
 * actually have adjustable ancestry.
 */
export function physicalCoupledTargetDependencies(
  members: readonly CoupledTargetDependenciesMember[],
): boolean {
  const forward: number[][] = members.map((): number[] => []);
  const reverse: number[][] = members.map((): number[] => []);
  const adjustable = members.map(prepareAdjustableAncestry);
  for (const [index, member] of members.entries())
    for (const binding of member.plan.bindings) {
      const peer: number = members.findIndex(
        (other: CoupledTargetDependenciesMember): boolean => other.body === binding.target.body,
      );
      if (
        binding.weight === 0 ||
        peer < 0 ||
        peer === index ||
        !adjustable[peer]!(binding.target.bone)
      )
        continue;
      forward[index]!.push(peer);
      reverse[peer]!.push(index);
    }
  return reachable(forward) && reachable(reverse);

  function reachable(graph: readonly number[][]): boolean {
    const seen: boolean[] = members.map((): boolean => false);
    seen[0] = true;
    const visited: number[] = [0];
    for (const member of visited)
      for (const peer of graph[member]!) {
        if (seen[peer] === true) continue;
        seen[peer] = true;
        visited.push(peer);
      }
    return visited.length === members.length;
  }
}
