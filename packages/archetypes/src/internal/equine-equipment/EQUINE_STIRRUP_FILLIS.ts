import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Traditional Fillis overall height and clear eye width, metres, from AJ Tack
 * (ajtack.com/products/aj-tack-stainless-steel-fillis-stirrup-irons).
 */
export const EQUINE_STIRRUP_FILLIS: Readonly<{ height: number; eye: number }> =
  {
    height: 4.5 * AutoMovieArchetypeUnits.INCH,
    eye: 1.25 * AutoMovieArchetypeUnits.INCH,
  };
