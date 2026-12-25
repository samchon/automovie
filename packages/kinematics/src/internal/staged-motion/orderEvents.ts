import type { IAutoMovieStagedEvent } from "@automovie/interface";

/** An end before what begins at the same second. */
const KINDS: readonly IAutoMovieStagedEvent["kind"][] = [
  "end",
  "change",
  "impact",
  "instant",
  "begin",
];

/** Compare two events by their second, then by the ids and passes of their statements, then by their kind. */
export function orderEvents(
  a: IAutoMovieStagedEvent,
  b: IAutoMovieStagedEvent,
): number {
  return a.second - b.second
    || orderLists(a.statement.path, b.statement.path)
    || orderLists(a.statement.passes, b.statement.passes)
    || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind);
}

function orderLists<Value extends string | number>(
  a: readonly Value[],
  b: readonly Value[],
): number {
  const at: number = a.findIndex((one, index) => one !== b[index]);
  if (at < 0) return a.length - b.length;
  return at >= b.length || a[at]! > b[at]! ? 1 : -1;
}
