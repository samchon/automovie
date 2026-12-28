import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import type { IMeasurePredicate } from "./IMeasurePredicate";
import type { IMeasureReader } from "./IMeasureReader";
import type { StatementWalk } from "./StatementWalk";
import { walkBounds } from "./walkBounds";
import { walkMeasure } from "./walkMeasure";

/**
 * Take a predicate of a statement and write its measures to the end of `readers`.
 *
 * @param holds False under an odd number of negations. All parts false is then any part
 * false, and the reverse.
 */
export function walkPredicate(
  walk: StatementWalk,
  seconds: Float64Array,
  predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
  readers: IMeasureReader[],
  holds: boolean = true,
): IMeasurePredicate {
  const leafOf = (
    node: Exclude<
      AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
      { readonly type: "not" | "all" | "any" }
    >,
    parity: boolean,
  ): IMeasurePredicate => {
    switch (node.type) {
      case "within": {
        const measure: number = readers.length;
        walkMeasure(walk, node.measure, readers);
        const bounds = walkBounds(walk, seconds, node.within);
        return {
          type: "within",
          measure,
          bounds,
          stated: node.within,
          tolerance: node.tolerance ?? null,
          holds: parity,
        };
      }
      case "active":
        return { type: "active", statement: walk.named(), holds: parity };
      case "after":
        return { type: "after", moment: walk.moment(), holds: parity };
      case "taken":
        return { type: "taken", frame: walk.frame(), holds: parity };
    }
  };
  const unwrap = (
    node: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
    parity: boolean,
  ): readonly [
    Exclude<AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>, { readonly type: "not" }>,
    boolean,
  ] => {
    let current = node;
    let sign = parity;
    while (current.type === "not") {
      current = current.of;
      sign = !sign;
    }
    return [current, sign];
  };
  const [root, rootHolds] = unwrap(predicate, holds);
  if (root.type !== "all" && root.type !== "any") return leafOf(root, rootHolds);
  const stack: {
    readonly type: "all" | "any";
    readonly parts: readonly AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>[];
    readonly holds: boolean;
    index: number;
    readonly built: IMeasurePredicate[];
  }[] = [
    {
      type: (root.type === "all") === rootHolds ? "all" : "any",
      parts: root.of,
      holds: rootHolds,
      index: 0,
      built: [],
    },
  ];
  let result: IMeasurePredicate | undefined;
  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    if (top.index < top.parts.length) {
      const [child, childHolds] = unwrap(top.parts[top.index++]!, top.holds);
      if (child.type === "all" || child.type === "any") {
        stack.push({
          type: (child.type === "all") === childHolds ? "all" : "any",
          parts: child.of,
          holds: childHolds,
          index: 0,
          built: [],
        });
      } else {
        top.built.push(leafOf(child, childHolds));
      }
    } else {
      stack.pop();
      const combined: IMeasurePredicate = { type: top.type, of: top.built };
      if (stack.length === 0) result = combined;
      else stack[stack.length - 1]!.built.push(combined);
    }
  }
  return result!;
}
