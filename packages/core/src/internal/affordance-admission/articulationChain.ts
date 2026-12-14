import type { IAutoMovieAffordance } from "@automovie/interface";

import { ARTICULATION_KINDS } from "./ARTICULATION_KINDS";

/**
 * A coordinate's articulations, upstream through follows, or null for an
 * invalid reference or cycle.
 */
export function articulationChain(
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
  id: string,
): IAutoMovieAffordance[] | null {
  const path: IAutoMovieAffordance[] = [];
  let at: IAutoMovieAffordance | undefined = byId.get(id);
  for (;;) {
    if (
      at === undefined ||
      !ARTICULATION_KINDS.includes(at.kind) ||
      path.includes(at)
    )
      return null;
    path.push(at);
    if (at.follows === undefined) return path;
    at = byId.get(at.follows.id);
  }
}
