import type { IAutoMovieStagedRelation } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import { sameAddress } from "./sameAddress";

/** The relation of the motion that a statement of the staging states, or `null` when it never held. */
export function findRelation(
  context: IMeasureContext,
  statement: number,
): IAutoMovieStagedRelation | null {
  const { address } = context.staging.statements[statement]!;
  if (context.relationAt)
    return context.relationAt(context.statementAt(address));
  return context.motion.relations.find((one) => sameAddress(one.statement, address)) ??
    null;
}
