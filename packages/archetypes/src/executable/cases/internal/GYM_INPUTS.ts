/** Synthetic assembly measurements for declaration and furnishing cases. */
export const GYM_INPUTS = {
  bench: {
    kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  },
  dumbbell: { kind: "fixed", handle: 0.13, diameter: 0.03, squat: 0.8, mass: 8 },
  barbell: { grip: 0.6, hand: 0.1, load: 0 },
  kettlebell: { kind: "competition", diameter: 0.21, window: 0.12 },
  rack: {
    kind: "squat", width: 1.1, height: 2, post: 0.06, hook: 0.08, lip: 0.02, barDiameter: 0.028, mass: 54,
  },
  pullUpBar: {
    gym: { kind: "gym", height: 2.2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 },
    horizontalBar: { kind: "horizontalBar", upright: 0.04, mass: 60 },
  },
} as const;
