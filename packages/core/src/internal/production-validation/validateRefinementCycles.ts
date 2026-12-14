import type { IAutoMovieViolationCollector } from "@automovie/interface";

import type { IAuthoredScriptNode } from "./IAuthoredScriptNode";

/**
 * Memoize each parent chain's first repeated node, then report in authored id
 * order.
 */
export function validateRefinementCycles(
  byId: ReadonlyMap<string, IAuthoredScriptNode>,
  out: IAutoMovieViolationCollector,
  path: string,
): void {
  const completed: Set<string> = new Set();
  const cycleAt: Map<string, string> = new Map();
  for (const id of byId.keys()) {
    if (completed.has(id)) continue;
    const trail: string[] = [];
    const active: Map<string, number> = new Map();
    let cursor: string | null = id;
    while (
      cursor !== null &&
      byId.has(cursor) &&
      !completed.has(cursor) &&
      !active.has(cursor)
    ) {
      active.set(cursor, trail.length);
      trail.push(cursor);
      cursor = byId.get(cursor)!.node.parent;
    }
    const cycleStart: number | undefined =
      cursor === null ? undefined : active.get(cursor);
    const repeated: string | undefined =
      cursor === null
        ? undefined
        : cycleStart === undefined
          ? cycleAt.get(cursor)
          : cursor;
    trail.forEach((node: string, index: number): void => {
      if (repeated !== undefined)
        cycleAt.set(
          node,
          cycleStart !== undefined && index >= cycleStart ? node : repeated,
        );
      completed.add(node);
    });
  }
  for (const [id, entry] of byId) {
    const repeated: string | undefined = cycleAt.get(id);
    if (repeated !== undefined)
      out.push(
        "type",
        `${path}[${entry.index}].parent`,
        `refinement chain of "${id}" is cyclic at "${repeated}"`,
        repeated,
      );
  }
}
