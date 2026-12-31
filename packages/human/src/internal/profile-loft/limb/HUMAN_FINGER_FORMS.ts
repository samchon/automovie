import { HUMAN_FINGER_FORM } from "./HUMAN_FINGER_FORM";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import { formHumanDigit } from "./formHumanDigit";

/** Plate of a finger's nail. ESTIMATE: mean of the four fingers of one woman. */
const NAIL: IHumanDigitForm.INail = { from: 0.48, to: 0.93, breadth: 0.665 };

/** A finger as long past its last joint and as thick as published means say, turned by the arch of the hand. */
const finger = (
  name: string,
  roll: number,
  girth: number,
  along: number,
): IHumanDigitForm => formHumanDigit(HUMAN_FINGER_FORM, {
  joints: [
    "leftHand",
    ...["Proximal", "Intermediate", "Distal"].map((joint) => `left${name}${joint}`),
  ],
  roll,
  girth,
  tip: { along, side: 0, front: -0.05 },
  nail: NAIL,
  ring: 2,
});

/**
 * Thumb and fingers of the left hand from their metacarpals outwards. The fingers
 * share one skin.
 *
 * The girths are those of both joints of women and men against the middle finger. The
 * thumb has 0.338 of the hand's girth round its joint in the same survey, 63.0 and 72.3 mm.
 * The end of the skin is the end bone with its soft tip against the bone before it.
 * ESTIMATE: the turns, and the other shares of the thumb, were read on one woman.
 *
 * @reference [T. M. Greiner, Hand anthropometry of U.S. Army personnel, 1991](https://archive.org/details/DTIC_ADA244533): girths of the joints of 1,304 women and 1,003 men
 * @reference [Proportions of Hand Segments](https://scielo.conicyt.cl/pdf/ijmorphol/v28n3/art15.pdf): lengths of the bones of the fingers and of their soft tips
 */
export const HUMAN_FINGER_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  thumb: {
    joints: ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal"],
    roll: 74.2,
    tip: { along: 0.866, side: 0, front: -0.1652 },
    nail: { from: 0.45, to: 0.875, breadth: 0.7 },
    ring: 3,
    skin: {
      stations: [
        { place: 0, girth: { handCircumference: 0.683 }, ratio: 1.006, square: 0, side: -0.365, front: -0.651 },
        { place: 0.5, girth: { handCircumference: 0.566 }, ratio: 1.016, square: 0, side: -0.008, front: -0.267 },
        { place: 1, girth: { handCircumference: 0.408 }, ratio: 1.013, square: 0, side: 0.094, front: -0.249 },
        { place: 1.5, girth: { handCircumference: 0.325 }, ratio: 0.909, square: 0, side: 0.011, front: -0.118 },
        { place: 2, girth: { handCircumference: 0.338 }, ratio: 0.849, square: 0, side: 0.037, front: -0.539, calipers: ["thumbBreadth"] },
        { place: 2.45, girth: { handCircumference: 0.29 }, ratio: 0.787, square: 0, side: 0.124, front: -0.472 },
      ],
      swellings: {
        knuckleBack: { place: 0.944, direction: 90, height: 0.301, above: 0.258, below: 0.337, width: 89.8 },
        jointBack: { place: 1.952, direction: 90, height: 0.471, above: 0.395, below: 0.406, width: 81.9 },
        proximalPad: { place: 0.812, direction: 235.2, height: 0.294, above: 0.12, below: 0.406, width: 33.9 },
        middlePad: { place: 1.443, direction: 270, height: 0.299, above: 0.256, below: 0.291, width: 71.1 },
      },
      // The flesh of the hand runs out along the whole metacarpal. Over half of it the thumb would leave the hand as a step.
      // ESTIMATE. The thumb takes over the outline from the thenar pad
      // halfway through the band. Keep the mean rate at this crossing.
      reach: {
        from: -0.4, root: -0.1, to: 3, depth: 0.2,
        band: { from: -0.1, to: 0.95, middleSlope: 1 },
        round: [{ from: -0.1, to: -0.4, power: 2 }, { from: 2.38, to: 3, power: 2.3 }],
      },
    },
  },
  index: finger("Index", 14.7, 0.993, 0.878),
  middle: finger("Middle", 3.2, 1, 0.811),
  ring: finger("Ring", 4.5, 0.93, 0.828),
  pinky: finger("Little", -10, 0.835, 1.087),
};
