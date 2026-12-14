import type { IContactFound } from "./IContactFound";
import type { IContactImpactHit } from "./IContactImpactHit";
import type { IContactStriking } from "./IContactStriking";

/**
 * The earlier of the contact found so far and a weapon's own, when it has one:
 * the lesser time, then the lesser weapon id.
 */
export function earlierContactFound(
  best: IContactFound | undefined,
  striking: IContactStriking,
  hit: IContactImpactHit | undefined,
): IContactFound | undefined {
  return hit !== undefined &&
    (best === undefined ||
      hit.time < best.time ||
      (hit.time === best.time && striking.weapon.id < best.striking.weapon.id))
    ? { striking, ...hit }
    : best;
}
