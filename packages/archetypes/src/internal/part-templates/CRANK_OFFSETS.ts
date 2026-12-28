/** The other pedal is half a turn ahead. Its spindle cancels the turn to keep the tread level. */
export const CRANK_OFFSETS = {
  crank: 180,
  leftSpindle: -180,
  rightSpindle: -180,
} as const;
