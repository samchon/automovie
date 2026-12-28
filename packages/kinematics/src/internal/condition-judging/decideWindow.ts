import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { answerMiss } from "./answerMiss";
import { mixMisses } from "./mixMisses";

/**
 * Find the leaves that decide a predicate where its answer does not change.
 *
 * Something true is decided by all of its parts, or by the cheapest true one of any.
 * Something false is decided by the part that is missed most of all parts, or least of any.
 * What is not known hangs on every part that is not known.
 *
 * @param cost Place of a leaf in the order in which leaves are asked.
 */
export function decideWindow(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
  cost: (leaf: IPredicateLeaf) => number,
): readonly IPredicateLeaf[] {
  const misses: Map<IMeasurePredicate, IEnclosed> = new Map();
  const minCosts: Map<IMeasurePredicate, number> = new Map();

  // Iterative post-order evaluation (preserves memoization for shared nodes).
  const evalStack: {
    readonly node: IMeasurePredicate;
    children: readonly IMeasurePredicate[] | null;
  }[] = [{ node: predicate, children: null }];
  while (evalStack.length > 0) {
    const top = evalStack[evalStack.length - 1]!;
    const { node } = top;
    if (misses.has(node)) {
      evalStack.pop();
      continue;
    }
    if (!("of" in node)) {
      evalStack.pop();
      misses.set(node, read(node));
      minCosts.set(node, cost(node));
      continue;
    }
    if (top.children === null) {
      const children: readonly IMeasurePredicate[] = node.of;
      top.children = children;
      for (let i = children.length - 1; i >= 0; --i) {
        const child = children[i]!;
        if (!misses.has(child)) evalStack.push({ node: child, children: null });
      }
    } else {
      evalStack.pop();
      const childMisses: IEnclosed[] = [];
      let minCost: number = Infinity;
      for (const part of top.children) {
        childMisses.push(misses.get(part)!);
        const c = minCosts.get(part)!;
        if (c < minCost) minCost = c;
      }
      misses.set(node, mixMisses(node.type, childMisses));
      minCosts.set(node, minCost);
    }
  }

  // Iterative left-to-right selection matching the recursive `pick`.
  const picked: IPredicateLeaf[] = [];
  const pickStack: IMeasurePredicate[] = [predicate];
  while (pickStack.length > 0) {
    const node: IMeasurePredicate = pickStack.pop()!;
    if (!("of" in node)) {
      picked.push(node);
      continue;
    }
    const answer: boolean | null = answerMiss(misses.get(node)!);
    const same: readonly IMeasurePredicate[] = node.of.filter(
      (part) => answerMiss(misses.get(part)!) === answer,
    );
    if (answer === null || (answer && node.type === "all")) {
      for (let i = same.length - 1; i >= 0; --i) pickStack.push(same[i]!);
      continue;
    }
    // The first of equal parts counts, so the answer does not depend on how they are gone through.
    let chosen: IMeasurePredicate | undefined;
    let bestKey: number = Infinity;
    for (const part of same) {
      let key: number;
      if (answer) key = minCosts.get(part)!;
      else {
        const { first, last } = misses.get(part)!;
        key =
          node.type === "all" ? -Math.max(first, last) : Math.max(first, last);
      }
      if (chosen === undefined || key < bestKey) {
        chosen = part;
        bestKey = key;
      }
    }
    if (chosen !== undefined) pickStack.push(chosen);
  }
  return picked;
}
