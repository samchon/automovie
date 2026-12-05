import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMoviePlanPhysicalContactTargets,
} from "@automovie/interface";

/**
 * Check that one group forms a reciprocal dependency through receivers that
 * actually have adjustable ancestry.
 */
export function physicalCoupledTargetDependencies(
  members: readonly Member[],
): boolean {
  const forward: number[][] = members.map((): number[] => []);
  const reverse: number[][] = members.map((): number[] => []);
  const adjustable = members.map(prepareAdjustableAncestry);
  for (const [index, member] of members.entries())
    for (const binding of member.plan.bindings) {
      const peer: number = members.findIndex(
        (other: Member): boolean => other.body === binding.target.body,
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

type Member = {
  readonly body: string;
  readonly bones: readonly string[];
  readonly profile: IAutoMoviePhysicalProfile;
  readonly plan: Pick<IAutoMoviePlanPhysicalContactTargets.IInput, "bindings">;
};

/**
 * Determine whether a probe can change the receiver's displayed placement.
 */
function prepareAdjustableAncestry(member: Member): (bone: string) => boolean {
  const { joints }: IAutoMoviePhysicalProfile = member.profile;
  const links = joints.map((joint: IAutoMoviePhysicalJoint) => ({
    bone: joint.child,
    parent: joints.findIndex((other): boolean => other.child === joint.parent),
    adjustable:
      member.bones.includes(joint.child) &&
      joint.axes.some(
        (axis: IAutoMoviePhysicalJointAxis): boolean =>
          axis.maximum > axis.minimum,
      ),
  }));
  return (bone: string): boolean => {
    let at: number = links.findIndex((link): boolean => link.bone === bone);
    for (; at >= 0; at = links[at]!.parent)
      if (links[at]!.adjustable) return true;
    return false;
  };
}
