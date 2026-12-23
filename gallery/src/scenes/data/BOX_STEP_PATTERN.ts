/** A box step as {@link danceSteps} takes it: ahead, across, back and home. */
export const BOX_STEP_PATTERN = [
  ["left", 0, 0.25],
  ["right", 0.15, 0.25],
  ["left", 0.15, 0.25],
  ["right", 0.15, 0],
  ["left", 0, 0],
  ["right", 0, 0],
] as const;
