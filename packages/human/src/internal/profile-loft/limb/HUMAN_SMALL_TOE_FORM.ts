import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Skin that the four small toes share, from the heel bone over their metatarsals
 * outwards. The girths are those of the third toe.
 *
 * ESTIMATE: the places are those of the joints and the pads. The shares were fitted
 * to the four small toes of one woman at once.
 */
export const HUMAN_SMALL_TOE_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.82, girth: { ballOfFootCircumference: 0.29 }, ratio: 1.009, square: 0.03, side: -0.653, front: -0.034 },
    { place: 1.25, girth: { ballOfFootCircumference: 0.32 }, ratio: 0.819, square: 0.03, side: -0.254, front: -0.322 },
    { place: 1.79, girth: { ballOfFootCircumference: 0.309 }, ratio: 1.121, square: 0.03, side: -0.337, front: -0.469 },
    { place: 2.27, girth: { ballOfFootCircumference: 0.224 }, ratio: 1.207, square: 0.03, side: -0.603, front: -0.348 },
    { place: 2.604, girth: { ballOfFootCircumference: 0.216 }, ratio: 0.956, square: 0.03, side: -0.482, front: -0.221 },
  ],
  swellings: {
    jointBack: { place: 2.36, direction: 90, height: 0.12, above: 0.46, below: 0.578, width: 67.2 },
    tipPad: { place: 2.718, direction: 270, height: 0.35, above: 0.285, below: 0.34, width: 67.2 },
  },
  reach: { from: 0.78, root: 0.9, to: 3, depth: 0.1, band: { from: 0.8, to: 1.04 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
};
