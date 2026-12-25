import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/**
 * The build of a piece of armour. All of it is authored except the palm's
 * share: the museum records give no opening, hinge, travel or lining.
 *
 * The cloth of `mail` is an estimate from how its rings turn on each other. With its
 * bending, mail of 7 kg on each square metre, as the recorded shirts have, falls in folds
 * some 5 cm broad. The weight of a metre of it shears it by about its own breadth. It
 * keeps its length along both rows, since the rings are of steel.
 *
 * `palm` is where the finger plates part from the back of the hand: a hand's
 * palm length, from the wrist crease to the middle finger's base crease, over
 * its length.
 *
 * @reference Made Good Designs, Hand size chart,
 *   https://madegooddesigns.com/tools/hand-size-chart/: the ANSUR II medians it
 *   computes, a man's 116 mm palm of a 193 mm hand. A woman's 108 of 180 agrees
 *   within 0.001. The survey's own report was not read.
 */
export const ARMOUR_BUILD: AutoMovieArchetypeArmour.IBuild = {
  facet: 22.5,
  rim: 45,
  brow: -22.5,
  crown: 3 / 8,
  lining: 0.02,
  visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
  torso: { neck: 1 / 3, shoulder: 1 / 6, arm: 1 / 3, spread: 1 / 3 },
  mail: {
    fabric: { bending: 0.01, shear: 70 },
    source: "Estimated from the play of linked steel rings; no mail was measured.",
  },
  hand: {
    cuff: 1 / 3,
    palm: 116 / 193,
    depth: 3 / 4,
    thumb: 1 / 3,
    fingerBend: 90,
    thumbBend: 60,
  },
  opening: { cuirass: 100, limb: 120 },
};
