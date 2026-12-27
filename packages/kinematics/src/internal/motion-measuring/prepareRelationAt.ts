import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";

/** Index the first played occurrence of each relation on the first question. */
export function prepareRelationAt(
  { relations }: Pick<IAutoMovieStagedMotion, "relations">,
  statementAt: IMeasureContext["statementAt"],
): (statement: number) => IAutoMovieStagedRelation | null {
  let first: Map<number, IAutoMovieStagedRelation> | undefined;
  return (statement) => {
    if (first === undefined) {
      first = new Map();
      for (const relation of relations) {
        const number = statementAt(relation.statement);
        if (number >= 0 && !first.has(number)) first.set(number, relation);
      }
    }
    return first.get(statement) ?? null;
  };
}
