import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IBodyChange } from "./IBodyChange";

/** Visit changes in author order, keeping repeated changes for the duplicate findings. */
export function indexChanges(
  statements: readonly IAutoMovieResolvedStatement[],
): ReadonlyMap<string, readonly IBodyChange[]> {
  const byId = new Map<string, IBodyChange[]>();
  for (const { statement, from: moment, frames } of statements) {
    if (statement.type !== "replace") continue;
    for (const id of new Set(statement.ends)) add(id, { moment });
    const seen = new Set<string>();
    statement.begins.forEach(({ body }, index) => {
      if (seen.has(body)) return;
      seen.add(body);
      add(body, { moment, frame: frames[index]! });
    });
  }
  return byId;

  function add(id: string, change: IBodyChange): void {
    const known = byId.get(id);
    if (known) known.push(change);
    else byId.set(id, [change]);
  }
}
