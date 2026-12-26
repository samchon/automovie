import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Skin that the four small toes share, from the heel bone over their metatarsals
 * and all three phalanges (proximal, intermediate, distal) outwards. The girths
 * are those of the third toe.
 *
 * ESTIMATE: the places are those of the metatarsal head, proximal/distal
 * interphalangeal joints and distal pulp; the shares were fitted to the four
 * small toes of one woman and centred on the phalangeal axis so every distal
 * joint stays inside its skin across builds.
 */
export const HUMAN_SMALL_TOE_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.82, girth: { ballOfFootCircumference: 0.29 }, ratio: 1.009, square: 0.03, side: -0.28, front: -0.034 },
    { place: 1.25, girth: { ballOfFootCircumference: 0.315 }, ratio: 0.85, square: 0.03, side: -0.12, front: -0.22 },
    { place: 2, girth: { ballOfFootCircumference: 0.295 }, ratio: 1.05, square: 0.03, side: -0.04, front: -0.28 },
    { place: 3, girth: { ballOfFootCircumference: 0.232 }, ratio: 1.08, square: 0.03, side: 0, front: -0.18 },
    { place: 3.55, girth: { ballOfFootCircumference: 0.216 }, ratio: 0.956, square: 0.03, side: 0, front: -0.13 },
  ],
  swellings: {
    jointBack: { place: 2.9, direction: 90, height: 0.12, above: 0.55, below: 0.55, width: 67.2 },
    tipPad: { place: 3.6, direction: 270, height: 0.32, above: 0.42, below: 0.42, width: 67.2 },
  },
  reach: { from: 0.78, root: 0.9, to: 4, depth: 0.1, band: { from: 0.8, to: 1.25 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 3.45, to: 4, power: 2.3 }] },
};
