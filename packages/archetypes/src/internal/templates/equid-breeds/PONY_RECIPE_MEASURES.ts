/**
 * Each breed's read figures: its mean height at the
 * withers and heart girth in Brooks et al. 2010's published rows
 * (`EquidSegments.BREEDS`), in metres.
 */
export const PONY_RECIPE_MEASURES = {
  shetland: { withersHeight: 1.053, girth: 1.358 },
  welshMountain: { withersHeight: 1.216, girth: 1.516 },
  welshPony: { withersHeight: 1.307, girth: 1.681 },
  dartmoor: { withersHeight: 1.257, girth: 1.507 },
  connemara: { withersHeight: 1.46, girth: 1.809 },
} as const;
