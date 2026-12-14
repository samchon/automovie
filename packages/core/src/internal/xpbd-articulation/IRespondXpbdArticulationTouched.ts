import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";

/**
 * A tree a contact touches, by its preparation: null once it cannot be
 * factored.
 */
export interface IRespondXpbdArticulationTouched {
  prepared: IRespondXpbdArticulationPrepared | null;
}
