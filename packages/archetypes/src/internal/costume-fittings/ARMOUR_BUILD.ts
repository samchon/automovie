import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { quotient } from "../authored-measures/quotient";

/**
 * The build of a piece of armour. All of it is an estimate except the palm's
 * share: the museum records give no opening, hinge, travel or lining.
 *
 * `palm` is where the finger plates part from the back of the hand: a hand's
 * palm length, from the wrist crease to the middle finger's base crease, over
 * its length.
 *
 * @reference [Made Good Designs, Hand size chart](https://madegooddesigns.com/tools/hand-size-chart/):
 *   the ANSUR II medians it computes, a man's 116 mm palm of a 193 mm hand. A
 *   woman's 108 of 180 agrees within 0.001. The survey's own report was not read.
 */
export const ARMOUR_BUILD: AutoMovieArchetypeArmour.IBuild = {
  facet: 22.5,
  rim: 45,
  brow: -22.5,
  crown: 0.375,
  lining: 0.02,
  visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
  torso: { neck: quotient<never>(1, 3), shoulder: quotient<never>(1, 6), arm: quotient<never>(1, 3), spread: quotient<never>(1, 3) },
  hand: {
    cuff: quotient<never>(1, 3),
    palm: quotient<never>(116, 193),
    depth: 0.75,
    thumb: quotient<never>(1, 3),
    fingerBend: 90,
    thumbBend: 60,
  },
  opening: { cuirass: 100, limb: 120 },
};
