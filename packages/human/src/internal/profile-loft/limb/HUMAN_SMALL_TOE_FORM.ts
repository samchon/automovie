import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Skin that the four small toes share, from the heel bone over their metatarsals
 * and all three phalanges (proximal, intermediate, distal) outwards. The girths
 * are those of the third toe.
 *
 * The girth beside the web is published. Derived: 53.2 mm on 26 men and 49.6 on 33 women (Silvério-António 2024, Clin Exp
 * Rheumatol 42:174) against the ball of 248.5 and 223.5 of the survey of 1988.
 *
 * ESTIMATE: the places are those of the metatarsal head, proximal/distal
 * interphalangeal joints and distal pulp; the middle joint is 1.05 as thick as the web, the narrow part before the nail 0.9 and the
 * pad 0.95. The sections are centred on the phalangeal axis so every distal joint stays inside its skin across builds.
 */
export const HUMAN_SMALL_TOE_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.82, girth: { ballOfFootCircumference: 0.26 }, ratio: 1.009, square: 0.03, side: -0.28, front: -0.034 },
    { place: 1.6, girth: { ballOfFootCircumference: 0.22 }, ratio: 1.12, square: 0.03, side: -0.08, front: -0.04 },
    { place: 2, girth: { ballOfFootCircumference: 0.231 }, ratio: 1.12, square: 0.03, side: -0.04, front: -0.16 },
    { place: 3, girth: { ballOfFootCircumference: 0.198 }, ratio: 1.05, square: 0.03, side: 0, front: -0.18 },
    { place: 3.55, girth: { ballOfFootCircumference: 0.209 }, ratio: 0.956, square: 0.03, side: 0, front: -0.13 },
  ],
  swellings: {
    jointBack: { place: 2.9, direction: 90, height: 0.12, above: 0.55, below: 0.55, width: 67.2 },
    tipPad: { place: 3.6, direction: 270, height: 0.32, above: 0.42, below: 0.42, width: 67.2 },
  },
  // The back of the foot is one arch over all heads, so a share of a girth round each bone cannot meet it on every toe. ESTIMATE: the tendon
  // that lifts a toe leaves its back a little beyond the middle joint; depth 0.22 (all builds, sexes, ages) buries each toe root cleanly inside the forefoot.
  reach: { from: 0.78, root: 0.9, to: 4, depth: 0.22, band: { from: 0.8, to: 1.25 }, crest: { from: 0.9, to: 2.3 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 3.45, to: 4, power: 2.3 }] },
};
