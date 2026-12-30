import type { IAutoMovieStagingCycle } from "@automovie/interface";

import { memberLists } from "./memberLists";

/** Identify a member by its own ids across passes and both adjoining intervals. */
export function memberDrawId(member: IAutoMovieStagingCycle.IMember): string {
  for (const { field, statements } of memberLists(member)) {
    if (statements.length === 0) continue;
    let first: string = statements[0]!.id;
    for (const one of statements) if (one.id < first) first = one.id;
    // A statement id cannot start with @. The three lists have separate namespaces.
    return field === "statements" ? first : `@${field}/${first}`;
  }
  return "@empty";
}
