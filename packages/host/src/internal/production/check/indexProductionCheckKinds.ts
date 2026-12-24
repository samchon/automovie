import type { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import { PRODUCTION_CHECK_KINDS } from "./kinds/PRODUCTION_CHECK_KINDS";

/**
 * Index the built-in check kinds and those of a production by name.
 *
 * @throws When a kind has no name or a name is taken.
 */
export function indexProductionCheckKinds(
  added: readonly AutoMovieHostProduction.ICheckKind[],
): ReadonlyMap<string, AutoMovieHostProduction.ICheckKind> {
  const kinds: Map<string, AutoMovieHostProduction.ICheckKind> = new Map();
  for (const kind of [...PRODUCTION_CHECK_KINDS, ...added]) {
    if (kind.kind.trim() === "" || kinds.has(kind.kind))
      throw new Error(`Each check kind needs a name of its own: ${kind.kind}.`);
    kinds.set(kind.kind, kind);
  }
  return kinds;
}
