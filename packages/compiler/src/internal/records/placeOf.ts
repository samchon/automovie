import type { IAsked } from "./IAsked";
import type { IQuery } from "./IQuery";

/**
 * Give the address of a record: its computation, its view and its identity. The
 * empty view is common to all entries and holds the answers that read nothing.
 */
export function placeOf(
  query: IQuery,
  view: string,
  asked: Pick<IAsked, "identity">,
): string {
  return `${query.name.length}:${query.name}|${view.length}:${view}|${asked.identity}`;
}
