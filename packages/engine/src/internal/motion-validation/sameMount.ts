import type { IAutoMovieBeatEndActorState } from "@automovie/interface";

/**
 * Require the same parent and bone on a non-null incoming mount.
 *
 * Mount persistence is identity equality rather than world-position proximity.
 *
 * Only a previously mounted actor invokes this predicate; a new mount is not
 * forbidden.
 *
 * Null incoming mount means the previous coupling was dropped.
 *
 * Two string comparisons cost their text lengths with constant working storage.
 *
 * All continuity boundaries share the same coupling identity law.
 *
 * Mount records are borrowed and only a boolean escapes.
 */
export function sameMount(
  prev: NonNullable<IAutoMovieBeatEndActorState["mount"]>,
  open: IAutoMovieBeatEndActorState["mount"],
): boolean {
  return (
    open !== null && open.parent === prev.parent && open.bone === prev.bone
  );
}
