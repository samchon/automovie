import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * How long and how wide a rowing machine is and how thick its chain, where the
 * author states none, metres. The chain's is estimated.
 *
 * @reference [Concept2 RowErg](https://www.concept2.com/ergs/rowerg): 96 in long, 2
 *   ft wide.
 */
export const ROWING_MACHINE_REFERENCE: Readonly<Record<"length" | "width" | "chain", number>> = {
  length: 96 * AutoMovieArchetypeUnits.INCH,
  width: 24 * AutoMovieArchetypeUnits.INCH,
  chain: 0.006,
};
