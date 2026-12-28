import type { IMeasurePredicate } from "./IMeasurePredicate";
import type { IPredicateLeaf } from "./IPredicateLeaf";

/** The leaves of a predicate in the order of its declaration. */
export function listLeaves(
  predicate: IMeasurePredicate,
): readonly IPredicateLeaf[] {
  const leaves: IPredicateLeaf[] = [];
  const stack: IMeasurePredicate[] = [predicate];
  while (stack.length > 0) {
    const node: IMeasurePredicate = stack.pop()!;
    if ("of" in node) {
      const children: readonly IMeasurePredicate[] = node.of;
      for (let i = children.length - 1; i >= 0; --i) stack.push(children[i]!);
    } else {
      leaves.push(node);
    }
  }
  return leaves;
}
