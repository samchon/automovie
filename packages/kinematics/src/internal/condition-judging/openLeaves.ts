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
  return walk(predicate).open;

  function walk(
    node: IMeasurePredicate,
  ): { readonly miss: IEnclosed; readonly open: readonly IPredicateLeaf[] } {
    const parts = "of" in node ? node.of.map(walk) : null;
    const miss: IEnclosed = "of" in node
      ? mixMisses(
          node.type,
          parts!.map((part) => part.miss),
        )
      : read(node);
    if (answerMiss(miss) !== null) return { miss, open: [] };
    return {
      miss,
      open: "of" in node ? parts!.flatMap((part) => part.open) : [node],
    };
  }
}
