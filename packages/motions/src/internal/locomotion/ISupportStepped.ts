import type { SupportFloorLaid } from "../support-contacts/SupportFloorLaid";
import type { ISupportStepKey } from "./ISupportStepKey";

/**
 * A step's keys, the floor places with them laid, and the seconds after the
 * set-down key.
 */
export interface ISupportStepped {
  keys: readonly ISupportStepKey[];
  laid: SupportFloorLaid;
  time: number;
}
