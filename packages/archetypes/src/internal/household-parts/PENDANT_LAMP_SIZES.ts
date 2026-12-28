import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";

const { FOOT, INCH } = AutoMovieArchetypeUnits;

/**
 * One pendant lamp, metres and kilograms. The cord's and the wall's thickness and the mass are
 * estimates.
 *
 * @reference [IKEA, SKURUP pendant lamp](https://www.ikea.com/us/en/p/skurup-pendant-lamp-black-70407124/):
 *   the height and the diameter of the shade and the length of the cord.
 */
export const PENDANT_LAMP_SIZES: Readonly<
  Record<AutoMovieArchetypePendantLamp.PartDimension | "mass", number>
> = {
  height: 11 * INCH,
  shade: 15 * INCH,
  cord: 4 * FOOT + 11 * INCH,
  wire: 0.006,
  wall: 0.001,
  mass: 1.36,
};
