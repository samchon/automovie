import type { RigCoupling } from "./RigCoupling";
import { changingTie } from "./changingTie";

/**
 * List the coordinates whose value a coupling can give from others.
 *
 * A sum with one value gives any one of the coordinates that count in it by their own value
 * alone, and the reader chooses which. A sum with a range and a loop give none. A tie that binds
 * for a while or one way gives none either, until `engageTies` has put in what it does then.
 */
export function followersOf(coupling: RigCoupling): readonly number[] {
  if (changingTie(coupling) !== null) return [];
  if (coupling.type !== "sum")
    return "follower" in coupling ? [coupling.follower] : [];
  const { factors, least, most, tables, times } = coupling;
  if (least !== most) return [];
  const coordinates: readonly number[] = [...coupling.coordinates];
  return coordinates.filter(
    (one, slot) =>
      factors[slot] !== 0 &&
      coordinates.indexOf(one) === coordinates.lastIndexOf(one) &&
      (tables?.[slot] ?? null) === null &&
      (times?.[slot] ?? -1) < 0 &&
      times?.includes(one) !== true,
  );
}
