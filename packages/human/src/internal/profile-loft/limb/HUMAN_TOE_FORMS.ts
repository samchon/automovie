import { HUMAN_SMALL_TOE_FORM } from "./HUMAN_SMALL_TOE_FORM";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanDigitTraits } from "./IHumanDigitTraits";
import { formHumanDigit } from "./formHumanDigit";

/** Plate of a small toe's nail on its distal phalanx. ESTIMATE: mean of the four toes of one woman. */
const NAIL: IHumanDigitForm.INail = { from: 0.34, to: 0.93, breadth: 0.78 };

const toe = (
  name: string,
  traits: Omit<IHumanDigitTraits, "joints" | "nail">,
): IHumanDigitForm => {
  const joints = ["leftCalcaneus", `left${name}Proximal`, `left${name}Intermediate`, `left${name}Distal`];
  const { girth, ratio = 1, front = 0, ...digit } = traits;
  if (girth === 1 && ratio === 1 && front === 0)
    return { joints, nail: NAIL, ...digit, skin: HUMAN_SMALL_TOE_FORM };
  return formHumanDigit(HUMAN_SMALL_TOE_FORM, { joints, nail: NAIL, ...traits });
};

/**
 * Toes of the left foot from their metatarsals outwards. `leftCalcaneus` is the
 * middle of the heel bone, from which every toe's first bone is counted. The four
 * small toes share one skin.
 *
 * The girths of the small toes against the third are published: 1.05, 0.97 and 0.98 of it beside the web, on 26 men and 33 women
 * alike (Silvério-António 2024, Clin Exp Rheumatol 42:174). ESTIMATE: the shares of the big toe, and what else tells the small toes
 * apart, were read on one woman.
 */
export const HUMAN_TOE_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  bigtoe: {
    joints: ["leftCalcaneus", "leftHalluxProximal", "leftHalluxDistal"],
    roll: 1.6,
    tip: { along: 1.1524, side: -0.1092, front: 0.0867 },
    nail: { from: 0.612, to: 0.962, breadth: 0.799 },
    skin: {
      stations: [
        // ESTIMATE for all builds, sexes and ages: the skin lies round the bone at the root, so its inner side goes on from that of the ball. A
        // quarter of the radius farther outside, the ball stood 10 mm beside the toe like a bunion.
        { place: 0.82, girth: { ballOfFootCircumference: 0.53 }, ratio: 0.883, square: 0.095, side: -0.1, front: -0.116 },
        // Own: from here the back of the toe falls evenly from that of the foot to its joint.
        { place: 1.15, girth: { ballOfFootCircumference: 0.535 }, ratio: 0.92, square: 0.095, side: -0.02, front: -0.08 },
        { place: 1.6, girth: { ballOfFootCircumference: 0.435 }, ratio: 0.94, square: 0.095, side: -0.06, front: -0.283 },
        { place: 2.058, girth: { ballOfFootCircumference: 0.335 }, ratio: 0.764, square: 0.095, side: -0.023, front: -0.426 },
        { place: 2.3, girth: { ballOfFootCircumference: 0.343 }, ratio: 0.711, square: 0.095, side: -0.031, front: -0.415 },
        { place: 2.6, girth: { ballOfFootCircumference: 0.31 }, ratio: 0.718, square: 0.095, side: -0.062, front: -0.282 },
      ],
      swellings: {
        metatarsalHead: { place: 0.915, direction: 90, height: 0.371, above: 0.251, below: 0.595, width: 42.8 },
        jointBack: { place: 2.014, direction: 90, height: 0.345, above: 0.51, below: 0.476, width: 38.4 },
        tipPad: { place: 2.522, direction: 270, height: 0.052, above: 0.473, below: 0.383, width: 75.8 },
      },
      // ESTIMATE (all builds, sexes, ages): depth 0.22 buries the proximal hallux root cleanly inside the forefoot beyond the loft blend radius.
      // A share of the ball's girth alone cannot meet the back of the foot on everybody, so the back goes on from it as those of the small toes
      // do. ESTIMATE: it has its own height from the interphalangeal joint on, where the tendon that lifts the toe ends.
      reach: { from: 0.62, root: 0.9, to: 3, depth: 0.22, band: { from: 0.64, to: 1.08 }, crest: { from: 0.9, to: 2 }, round: [{ from: 0.74, to: 0.62, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  indextoe: toe("Toe2", { roll: -2.6, girth: 1.05, ratio: 0.9, front: 0.08, tip: { along: 1.356, side: 0, front: -0.05 } }),
  middletoe: toe("Toe3", { roll: -2.8, girth: 1, tip: { along: 1.054, side: 0, front: -0.05 } }),
  ringtoe: toe("Toe4", { roll: -6.3, girth: 0.97, ratio: 1.001, front: 0.02, tip: { along: 0.94, side: 0, front: -0.05 } }),
  littletoe: toe("Toe5", { roll: 6.5, girth: 0.98, ratio: 1, front: -0.03, tip: { along: 1.372, side: 0, front: -0.05 } }),
};
