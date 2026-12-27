import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Skin that the four fingers share, from their metacarpals outwards. The girths are
 * those of the middle finger.
 *
 * Source: the shares at both joints, 2 and 3, are the mean of women (0.329, 0.273) and men
 * (0.326, 0.271), whose hands were taped in the same survey. ESTIMATE: the other places are
 * those of the pads. Their shares against the joints beside them, and all proportions, were
 * fitted to the four fingers of one woman at once.
 *
 * @reference [T. M. Greiner, Hand anthropometry of U.S. Army personnel, 1991](https://archive.org/details/DTIC_ADA244533): girths of the joints of 1,304 women and 1,003 men
 */
export const HUMAN_FINGER_FORM: IHumanLimbForm = {
  stations: [
    {
      place: 0.75,
      girth: { handCircumference: 0.459 },
      ratio: 1.005,
      square: 0.02,
      side: 0,
      front: -0.278,
    },
    {
      place: 1.1,
      girth: { handCircumference: 0.395 },
      ratio: 0.947,
      square: 0.02,
      side: 0,
      front: -0.214,
    },
    {
      place: 1.55,
      girth: { handCircumference: 0.3285 },
      ratio: 0.946,
      square: 0.02,
      side: 0,
      front: -0.034,
    },
    {
      place: 2,
      girth: { handCircumference: 0.3275 },
      ratio: 0.894,
      square: 0.02,
      side: 0,
      front: 0.018,
    },
    {
      place: 2.5,
      girth: { handCircumference: 0.291 },
      ratio: 0.849,
      square: 0.02,
      side: 0,
      front: 0.01,
    },
    {
      place: 3,
      girth: { handCircumference: 0.272 },
      ratio: 0.804,
      square: 0.02,
      side: 0,
      front: -0.077,
    },
    {
      place: 3.45,
      girth: { handCircumference: 0.247 },
      ratio: 0.79,
      square: 0.02,
      side: 0,
      front: -0.103,
    },
  ],
  swellings: {
    knuckleBack: {
      place: 2.05,
      direction: 90,
      height: 0.155,
      above: 0.216,
      below: 0.198,
      width: 67.299,
    },
    jointBack: {
      place: 2.943,
      direction: 90,
      height: 0.131,
      above: 0.352,
      below: 0.366,
      width: 64.532,
    },
    proximalPad: {
      place: 1.7,
      direction: 270,
      height: 0.071,
      above: 0.223,
      below: 0.233,
      width: 68.428,
    },
    middlePad: {
      place: 2.493,
      direction: 270,
      height: 0.093,
      above: 0.211,
      below: 0.319,
      width: 70.512,
    },
    tipPad: {
      place: 3.426,
      direction: 270,
      height: 0.039,
      above: 0.227,
      below: 0.384,
      width: 30.078,
    },
  },
  reach: {
    from: 0.62,
    root: 0.85,
    to: 4,
    depth: 0.1,
    band: { from: 0.66, to: 1.1 },
    round: [
      { from: 0.85, to: 0.62, power: 2 },
      { from: 3.38, to: 4, power: 2.3 },
    ],
  },
};
