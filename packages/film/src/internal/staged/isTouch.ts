import type { IAutoMovieStagedEvent } from "@automovie/interface";

/**
 * Whether bodies come together at an event: an impact, or the begin of a relation.
 *
 * The begin of any other statement, such as a goal, brings nothing together. An
 * impact without a relation is one that nobody declared, such as the fall of a
 * loose body.
 */
export function isTouch(
  { kind, relation }: Pick<IAutoMovieStagedEvent, "kind" | "relation">,
): boolean {
  return kind === "impact" || (kind === "begin" && relation !== -1);
}
