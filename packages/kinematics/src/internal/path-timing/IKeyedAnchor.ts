import type { IKeyedKnot } from "./IKeyedKnot";

/** A place of a keyed way whose second is stated, with the pause that follows. */
export interface IKeyedAnchor extends IKeyedKnot {
  /** Seconds that the way stands there after the stated one. */
  readonly wait: number;
}
