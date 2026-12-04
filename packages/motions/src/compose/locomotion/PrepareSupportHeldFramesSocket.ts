import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";

/*
 * The retained contact selection and the solved frames used by support
 * playback.
 */

/*
 * The sole socket a floor foot holds through its window, by its contact; none
 * for a contact that holds none.
 */
export type PrepareSupportHeldFramesSocket = (
  contact: ISupportContactPlaced,
) => "heel" | "ball" | undefined;
