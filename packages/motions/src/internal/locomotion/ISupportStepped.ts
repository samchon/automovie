import type { SupportFloorLaid } from "../support-contacts/SupportFloorLaid";
import type { ISupportStepKey } from "./ISupportStepKey";

/**
 * A step's intermediate keys and the floor places they establish.
 */
export interface ISupportStepped {
  keys: readonly ISupportStepKey[];
  laid: SupportFloorLaid;
}
