import type { IHumanLidLaw } from "./IHumanLidLaw";

/**
 * How the left eye's lids turn about the globe centre under the lid channels
 * and follow the eye, on the clinical axes of the eye (flexion about -Z, down
 * and closing for the upper lid; abduction about +X; twist about +Y, toward
 * the model's left).
 *
 * Derived: `convertHumanFaceLaws` fits each margin's turn about its globe
 * centre by Horn's method, which leaves at most 1.35 mm. Both eyes agree. The
 * upper lid closes nearly alone, as it does in life.
 *
 * Over 40 degrees of vertical gaze the upper margin moves 9.1 mm and the lower
 * one 2.2 mm, alike in both directions.
 * Derived: `2 r cos(rest) sin(20 g)` on a globe of 12 mm gives the lower lid a
 * share `g` of 0.32.
 * ESTIMATE: the upper lid takes the whole turn. The formula gives 1.18, but the
 * markers sat on the lashes ahead of the globe, and a lid that outran the eye
 * would cover the pupil in down-gaze.
 *
 * ESTIMATE: the sideways follow divides the turns HM08's margins make under
 * `eyeLookIn` and `eyeLookOut` by `HUMAN_EYE_TURN`, whose gaze HM08 does not
 * state. In and out agree within 0.001.
 *
 * @reference MakeHuman HM08, `faceunits01` targets `eyeBlink`, `eyeWide`,
 *   `eyeSquint`, `cheekSquint`, `eyeLookIn` and `eyeLookOut`, CC0: the margins'
 *   motion.
 * @reference J. V. P. Leite et al., Braz. J. Med. Biol. Res. 39, 2006,
 *   1651-1657, doi:10.1590/S0100-879X2006001200017: the vertical follow.
 */
export const HUMAN_LID_LAW: IHumanLidLaw = {
  // The blink's closing sum, upper flexion less lower.
  contact: 41.545 - 0.022,
  channels: {
    blink: {
      upper: { flexion: 41.545, abduction: -3.868, twist: 2.924 },
      lower: { flexion: 0.022, abduction: -0.642, twist: 0.402 },
    },
    wide: {
      upper: { flexion: -10.584, abduction: 0.646, twist: -1.579 },
      lower: { flexion: 0.675, abduction: 0.187, twist: -0.009 },
    },
    squint: {
      upper: { flexion: 0, abduction: 0, twist: 0 },
      lower: { flexion: -11.386, abduction: -1.38, twist: -1.399 },
    },
    // The cheek's raise lifts the lower lid as the squint does, and rolls it.
    cheek: {
      upper: { flexion: 0.022, abduction: 0.026, twist: -0.008 },
      lower: { flexion: -4.268, abduction: 1.834, twist: 0.716 },
    },
  },
  follow: {
    upper: [
      { from: "flexion", to: "flexion", positive: 1, negative: 1 },
      { from: "twist", to: "abduction", positive: -0.03, negative: -0.029 },
      { from: "twist", to: "twist", positive: 0.047, negative: 0.048 },
    ],
    lower: [
      { from: "flexion", to: "flexion", positive: 0.32, negative: 0.32 },
      { from: "twist", to: "abduction", positive: 0.017, negative: 0.017 },
      { from: "twist", to: "twist", positive: 0.058, negative: 0.058 },
    ],
  },
};
