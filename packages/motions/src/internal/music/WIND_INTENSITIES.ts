import type { IWindIntensity } from "./IWindIntensity";

/** Three ways of playing. The degrees are authored choices. */
export const WIND_INTENSITIES = {
  soft: {
    breath: { chest: [-3, 0, 0], leftShoulder: [0, 3, 0], rightShoulder: [0, 3, 0] },
    moves: [{ type: "joints", angles: { spine: [0, 2, 0] }, other: { spine: [0, -2, 0] }, pattern: [1, 0, 1, 0] }],
  },
  expressive: {
    breath: { chest: [-5, 0, 0], leftShoulder: [0, 5, 0], rightShoulder: [0, 5, 0] },
    moves: [
      { type: "joints", angles: { spine: [0, 4, 0] }, other: { spine: [0, -4, 0] }, pattern: [1, 0, 1, 0] },
      // The trunk bends back on the first beat of a bar, and the bell goes up with it.
      { type: "joints", angles: { spine: [-6, 0, 0], head: [-4, 0, 0] }, pattern: [1, 0, 0, 0] },
    ],
  },
  solo: {
    breath: { chest: [-7, 0, 0], leftShoulder: [0, 7, 0], rightShoulder: [0, 7, 0] },
    moves: [
      { type: "joints", angles: { spine: [0, 6, 4] }, other: { spine: [0, -6, -4] } },
      { type: "joints", angles: { spine: [-12, 0, 0], head: [-8, 0, 0] }, pattern: [1, 0, 0.6, 0] },
      { type: "bounce", knee: 14, pitch: 0 },
    ],
  },
} as const satisfies Readonly<Record<string, IWindIntensity>>;
