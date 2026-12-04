import type { ISupportStepKey } from "./ISupportStepKey";
import type { SupportFloorLaid } from "../../internal/support-contacts/SupportFloorLaid";

/*
 * A step's keys, the floor places with them laid, and the seconds after the
 * set-down key.
 */
export interface ISupportStepped {
  keys: readonly ISupportStepKey[];
  laid: SupportFloorLaid;
  time: number;
}
