import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";

/**
 * The sizes a high chair has until its author states others. The legs, the
 * shell and its sides are estimated.
 *
 * @reference [IKEA, ANTILOP high chair](https://www.ikea.com.tr/en/p89041709): 56
 *   by 59 by 90 cm, with a seat 54 cm high, 25 cm wide and 22 cm deep.
 */
export const HIGH_CHAIR_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeHighChair.Dimension, number>>
> = {
  width: 0.56,
  depth: 0.59,
  height: 0.9,
  seatHeight: 0.54,
  seatWidth: 0.25,
  seatDepth: 0.22,
  leg: 0.025,
  shell: 0.02,
  sideHeight: 0.18,
};
