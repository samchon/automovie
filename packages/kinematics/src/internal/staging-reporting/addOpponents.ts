import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import { sameAddress } from "../motion-measuring/sameAddress";

/** Put opponents behind others, each of them once and the earlier ones first. */
export function addOpponents(
  before: readonly IAutoMovieStagingOpponent[],
  more: readonly IAutoMovieStagingOpponent[],
): readonly IAutoMovieStagingOpponent[] {
  const all: IAutoMovieStagingOpponent[] = [];
  for (const one of [...before, ...more])
    if (
    !all.some((other) => isSame(one, other))
  )
    all.push(one);
  return all;
}

function isSame(
  a: IAutoMovieStagingOpponent,
  b: IAutoMovieStagingOpponent,
): boolean {
  if (a.type === "statement")
    return b.type === "statement" &&
    sameAddress(a.statement, b.statement);
  return b.type === "limit" &&
    a.body === b.body &&
    a.part === b.part &&
    a.field === b.field &&
    a.limit.unit === b.limit.unit &&
    a.limit.value === b.limit.value;
}
