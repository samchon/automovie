import type { IContactImpactHit } from "./IContactImpactHit";
import type { IContactStriking } from "./IContactStriking";

/** The contact found so far: its weapon, the place of the body met and when. */
export interface IContactFound extends IContactImpactHit {
  striking: IContactStriking;
}
