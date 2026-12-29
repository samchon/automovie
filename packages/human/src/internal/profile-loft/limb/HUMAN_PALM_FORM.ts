import { HUMAN_KNUCKLE_PLACE } from "../../measure-landmarks/HUMAN_KNUCKLE_PLACE";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Hand without its digits, from the wrist to the web between the fingers round the third metacarpal.
 *
 * Among adults this skin differs little beside its girths, so all share it. ESTIMATE:
 * the places are those of the named muscles and bones, and the shares were fitted to
 * one woman.
 */
export const HUMAN_PALM_FORM: IHumanLimbForm = {
  stations: [
    // The section of the wrist as `HUMAN_ARM_FORM` states it, on the turned axes of the palm.
    { place: -0.103, girth: { wristCircumference: 1 }, ratio: 0.667, square: 0.044, side: 0, front: 0, calipers: ["wristSkinBreadth", "wristDepth"] },
    // ESTIMATE for all builds. At the end of the wrist blend the palm has gained
    // about half the difference between the wrist and mid-palm tapes. Keep its
    // centre between theirs so the thenar pad supplies the palmar prominence once.
    { place: 0.25, girth: { handCircumference: 0.52, wristCircumference: 0.5 }, ratio: 0.598, square: 0.044, side: -0.16, front: -0.13 },
    { place: 0.55, girth: { handCircumference: 1.041 }, ratio: 0.4, square: 0.044, side: -0.229, front: -0.171 },
    { place: HUMAN_KNUCKLE_PLACE, girth: { handCircumference: 1 }, ratio: 0.412, square: 0.044, side: -0.302, front: -0.058 },
    { place: 1.048, girth: { handCircumference: 0.841 }, ratio: 0.631, square: 0.044, side: -0.458, front: -0.119 },
    { place: 1.232, girth: { handCircumference: 0.388 }, ratio: 0.929, square: 0.044, side: -0.416, front: -0.97 },
  ],
  swellings: {
    thenar: { place: 0.425, direction: 330, height: 0.279, above: 0.316, below: 0.15, width: 27.7 },
    hypothenar: { place: 0.637, direction: 209.1, height: 0.435, above: 0.314, below: 0.366, width: 26.1 },
    // ESTIMATE. The radial hollow lies between the styloid and the thumb.
    // Carry the trapezium from the wrist to the thenar pad over equal spans.
    // Halving the peak as its distal span doubles keeps the first web free.
    trapezium: { place: 0.08, direction: 350.4, height: 0.1, above: 0.24, below: 0.24, width: 35.2 },
    metacarpalPads: { place: 1.009, direction: 264.3, height: 0.297, above: 0.425, below: 0.272, width: 80.1 },
    firstInterosseous: { place: 0.458, direction: 323.3, height: 0.731, above: 0.327, below: 0.53, width: 24 },
    indexHead: { place: 0.966, direction: 344.9, height: 0.591, above: 0.3, below: 0.154, width: 23.8 },
    littleHead: { place: 1.051, direction: 196.3, height: 0.916, above: 0.283, below: 0.218, width: 21.6 },
    knuckles: { place: 1.012, direction: 70.5, height: 0.104, above: 0.315, below: 0.096, width: 40.1 },
    carpus: { place: 0.288, direction: 84, height: 0.131, above: 0.204, below: 0.341, width: 72 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.3, depth: 0, seat: -0.12, band: { from: -0.12, to: 0.25 }, round: [{ from: 1.048, to: 1.3, power: 2.5 }], lean: { from: 0.205, to: HUMAN_KNUCKLE_PLACE } },
};
