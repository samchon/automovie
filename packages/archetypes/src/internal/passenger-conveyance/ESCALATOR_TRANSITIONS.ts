/** KONE planning guide 5.7 and 5.9. The lower speed changes run above a six-metre rise. */
export const ESCALATOR_TRANSITIONS = {
  threshold: 6,
  low: { level: 2, upperRadius: 1, lowerRadius: 1 },
  high: { level: 3, upperRadius: 1, lowerRadius: 1 },
  0.65: { level: 3, upperRadius: 1.5, lowerRadius: 1 },
  0.75: { level: 4, upperRadius: 2.6, lowerRadius: 2 },
} as const;
