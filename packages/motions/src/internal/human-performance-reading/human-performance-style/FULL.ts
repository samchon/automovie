import type { MannerPreference } from "./MannerPreference";

/** Controls available to actions accepting the complete manner contract. */
export const FULL: Readonly<Record<MannerPreference, true>> = {
  effort: true,
  intensity: true,
  pace: true,
  variation: true,
};
