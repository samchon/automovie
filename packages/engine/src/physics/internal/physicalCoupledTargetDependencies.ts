import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMoviePlanPhysicalContactTargets,
} from "@automovie/interface";

/*
 * Check that one group forms a reciprocal dependency through receivers that
 * actually have adjustable ancestry.
 */
export function physicalCoupledTargetDependencies(
  members: readonly Member[],
): boolean {
  const forward: number[][] = members.map((): number[] => []);
  const reverse: number[][] = members.map((): number[] => []);
  for (const [index, member] of members.entries())
    for (const binding of member.plan.bindings) {
      const peer: number = members.findIndex(
        (other: Member): boolean => other.body === binding.target.body,
      );
      if (
        binding.weight === 0 ||
        peer < 0 ||
        peer === index ||
        !adjustableAncestry(members[peer]!, binding.target.bone)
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
  readonly plan: Pick<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    "profiles" | "bindings"
  >;
};

/*
 * Determine whether a probe can change the receiver's displayed placement.
 */
function adjustableAncestry(member: Member, bone: string): boolean {
  const { joints }: IAutoMoviePhysicalProfile =
    member.plan.profiles[member.body]!;
  function carrier(child: string): IAutoMoviePhysicalJoint | undefined {
    return joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === child,
    );
  }
  for (let joint = carrier(bone); joint; joint = carrier(joint.parent))
    if (
      member.bones.includes(joint.child) &&
      joint.axes.some(
        (axis: IAutoMoviePhysicalJointAxis): boolean =>
          axis.maximum > axis.minimum,
      )
    )
      return true;
  return false;
}
