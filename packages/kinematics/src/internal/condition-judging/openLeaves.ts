import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { answerMiss } from "./answerMiss";
import { mixMisses } from "./mixMisses";

/**
 * List the leaves of a predicate whose answer can still change that of the whole.
 *
 * A group whose answer is known needs none of its leaves any more, whatever they are. In every other one each part counts
 * whose own answer is not known, also where it alone would settle nothing: of `any(all(A, B), C)` with a false `C` neither
 * `A` nor `B` settles the whole, and both together do.
 */
export function openLeaves(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
): readonly IPredicateLeaf[] {
  if (!("of" in predicate))
    return answerMiss(read(predicate)) !== null ? [] : [predicate];
  const stack: {
    readonly type: "all" | "any";
    readonly children: readonly IMeasurePredicate[];
    index: number;
    readonly misses: IEnclosed[];
    readonly opens: IPredicateLeaf[];
  }[] = [{ type: predicate.type, children: predicate.of, index: 0, misses: [], opens: [] }];
  let rootOpen: readonly IPredicateLeaf[] = [];
  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    if (top.index < top.children.length) {
      const child: IMeasurePredicate = top.children[top.index++]!;
      if ("of" in child) {
        stack.push({ type: child.type, children: child.of, index: 0, misses: [], opens: [] });
      } else {
        const miss: IEnclosed = read(child);
        top.misses.push(miss);
        if (answerMiss(miss) === null) top.opens.push(child);
      }
    } else {
      stack.pop();
      const miss: IEnclosed = mixMisses(top.type, top.misses);
      const open: readonly IPredicateLeaf[] =
        answerMiss(miss) !== null ? [] : top.opens;
      if (stack.length === 0) {
        rootOpen = open;
      } else {
        const parent = stack[stack.length - 1]!;
        parent.misses.push(miss);
        for (const leaf of open) parent.opens.push(leaf);
      }
    }
  }
  return rootOpen;
}
