import type { IHumanHairLead } from "./IHumanHairLead";

/** One authored lock on one side of the head. */
export interface IHumanHairGuide extends IHumanHairLead {
  /** Its side of each part: minus one, one, or zero behind the part's end. */
  readonly sides: readonly number[];
}
