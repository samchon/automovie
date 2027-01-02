import type { AutoMovieArchetypeKeyRing } from "../../../../templates/props/AutoMovieArchetypeKeyRing";

export const KEY_RING_REFERENCE = {
  ringDiameter: 0.03,
  wireDiameter: 0.002,
  keyLength: 0.055,
  keyWidth: 0.022,
  keyThickness: 0.002,
  keyStep: 20,
  swingTravel: 60,
  mass: 0.04,
} as const satisfies Readonly<Record<AutoMovieArchetypeKeyRing.AuthoredDimension, number>>;
