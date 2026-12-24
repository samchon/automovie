import type { RigCoupling } from "./RigCoupling";

/**
 * List the coordinates whose value a coupling can give from others.
 *
 * A sum with one value gives any one of its terms, and the reader chooses which. A sum with a
 * range, a loop and a latch give none.
 */
export function followersOf(coupling: RigCoupling): readonly number[] {
  if (coupling.type === "sum")
    return coupling.least === coupling.most ? [...coupling.coordinates].filter((
      _,
      term,
    ) => coupling.factors[term] !== 0) : [];
  return "follower" in coupling ? [coupling.follower] : [];
}
