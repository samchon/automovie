import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceJoint,
} from "@automovie/interface";

/**
 * A coordinate's articulations, upstream through follows, or null for an
 * invalid reference or cycle.
 */
export function articulationChain(
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
  id: string,
): IAutoMovieAffordanceJoint[] | null {
  const path: IAutoMovieAffordanceJoint[] = [];
  let at: IAutoMovieAffordance | undefined = byId.get(id);
  for (;;) {
    if (at?.kind === undefined || path.includes(at)) return null;
    path.push(at);
    if (at.follows === undefined) return path;
    at = byId.get(at.follows.id);
  }
}
