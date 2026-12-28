/**
 * The sizes that makers publish of a handheld microphone and two floor stands, metres and
 * kilograms. The sources stand with the bands that read them. A maker that gives one size twice
 * is represented by its lesser minimum height and its greater boom.
 */
export const MICROPHONE_PUBLISHED = {
  handheld: { length: 0.1805, head: 0.0492, tail: 0.02508, mass: 0.33 },
  boomStand: { minHeight: 0.914, maxHeight: 1.6, boom: 0.8, spread: 0.65, mass: 2 },
  straightStand: { minHeight: 0.87, maxHeight: 1.575, baseDiameter: 0.25, mass: 3.6 },
} as const;
