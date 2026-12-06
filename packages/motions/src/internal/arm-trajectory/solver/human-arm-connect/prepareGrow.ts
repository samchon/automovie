import type { ISpace as IHumanArmConnectSpace } from "./ISpace";
import type { ITree as IHumanArmConnectTree } from "./ITree";
import type { IGrowth as IHumanArmConnectGrowth } from "./IGrowth";
import type { INode as IHumanArmConnectNode } from "./INode";
import { REFUSED } from "./REFUSED";
import { prepareLerp as humanArmConnectPrepareLerp } from "./prepareLerp";

/**
 * EXOTica's `growTree`: the tree's nearest state that the time order admits,
 * the sample's time corrected (`correctTime`), a step of the tree's range
 * toward it, kept where its motion is valid.
 * Parameter space: The compound space.
 * Returns: The reader of what growing a tree gives, at the tree, the sample
 * and EXOTica's `reverse_check_`: while the other tree connects, a sample too
 * near in time is refused rather than moved.
 */
export function prepareGrow(
  space: IHumanArmConnectSpace,
): (tree: IHumanArmConnectTree, sample: readonly number[], check: boolean) => IHumanArmConnectGrowth {
  const [start, end]: [number, number] = space.time;
  return (
    tree: IHumanArmConnectTree,
    sample: readonly number[],
    check: boolean,
  ): IHumanArmConnectGrowth => {
    const t: number = sample[space.dims]!;
    // The nearest by the time-ordered distance: a state the time order
    // refuses is 1e10 away (`reverseTimeDistance`, `forwardTimeDistance`).
    let near: number = 0;
    let least: number = Infinity;
    tree.nodes.forEach(({ q }: IHumanArmConnectNode, i: number): void => {
      const late: boolean = tree.forward
        ? q[space.dims]! > t
        : q[space.dims]! < t;
      const d: number = late ? REFUSED : space.distance(sample, q);
      if (d < least) {
        least = d;
        near = i;
      }
    });
    const from: readonly number[] = tree.nodes[near]!.q;
    const time: number = from[space.dims]!;

    // correctTime (time_indexed_rrt_connect.h): the least time between the
    // two states is the slowest coordinate's, its change over its velocity
    // limit; a sample nearer in time is moved to it, forward from the start
    // tree and backward from the goal tree, or refused while the other tree
    // connects; a time outside the query's is refused.
    let shortest: number = 0;
    for (let i: number = 0; i < space.dims; ++i)
      shortest = Math.max(
        shortest,
        Math.abs(sample[i]! - from[i]!) / space.velocities[i]!,
      );
    const changed: boolean = Math.abs(t - time) < shortest;
    if (changed && check) return { state: "trapped" };
    const corrected: number = changed
      ? time + (tree.forward ? shortest : -shortest)
      : t;
    if (corrected < start || corrected > end) return { state: "trapped" };
    const target: number[] = [...sample.slice(0, space.dims), corrected];
    const d: number = space.distance(from, target);
    const far: boolean = d > space.range;
    const state: number[] = far
      ? humanArmConnectPrepareLerp(from, target)(space.range / d)
      : target;
    const valid: boolean = tree.forward
      ? space.checkMotion(from, state)
      : space.valid(state) && space.checkMotion(state, from);
    if (!valid) return { state: "trapped" };
    return {
      state: changed || far ? "advanced" : "reached",
      node: { q: state, parent: near },
    };
  };
}
