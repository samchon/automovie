import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * How long and how wide a rowing machine is whose author states neither, metres.
 *
 * @reference Concept2 RowErg, https://www.concept2.com/ergs/rowerg: 96 in long, 2 ft
 *   wide.
 */
export const ROWING_MACHINE_REFERENCE: Readonly<Record<"length" | "width", number>> = {
  length: 96 * AutoMovieArchetypeUnits.INCH,
  width: 24 * AutoMovieArchetypeUnits.INCH,
};
