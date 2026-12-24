/**
 * The five digits of a hand that hangs with its thumb forward, from the thumb on.
 *
 * Places and lengths are shares of the stature: how far the first joint lies below
 * the wrist and before the middle of the hand, and the three segments. `lean` is the
 * angle from straight down toward the thumb, degrees. `later` is the time by which a
 * digit closes behind the first ones, seconds. All of it is test data.
 */
export const TRIAL_DIGITS = [
  { name: "Thumb", below: 0.016, before: 0.02, lean: 50, lengths: [0.0264, 0.018, 0.0124], bends: [[-10, 60], [0, 55], [-10, 80]], later: 0.05 },
  { name: "Index", below: 0.052, before: 0.018, lean: 0, lengths: [0.0227, 0.0128, 0.009], bends: [[-15, 90], [0, 100], [0, 70]], later: 0 },
  { name: "Middle", below: 0.052, before: 0.006, lean: 0, lengths: [0.0255, 0.015, 0.0099], bends: [[-15, 90], [0, 100], [0, 70]], later: 0 },
  { name: "Ring", below: 0.052, before: -0.006, lean: 0, lengths: [0.0236, 0.0147, 0.0099], bends: [[-15, 90], [0, 100], [0, 70]], later: 0.03 },
  { name: "Little", below: 0.052, before: -0.018, lean: 0, lengths: [0.0187, 0.0103, 0.0091], bends: [[-15, 90], [0, 100], [0, 70]], later: 0.03 },
] as const;
