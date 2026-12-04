import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import type { SupportFloorLaid } from "../../internal/support-contacts/SupportFloorLaid";

/*
 * A key's place lookup, by the floor places laid so far.
 */
export type SupportStepLocated = (laid: SupportFloorLaid) => SupportContactPlace;
