import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/** Each read deck's width, length and wheelbase, metres. */
export const SKATEBOARD_MODELS = {
  "7.75x31.75": {
    width: 7.75 * AutoMovieArchetypeUnits.INCH,
    length: 31.75 * AutoMovieArchetypeUnits.INCH,
    wheelbase: 14 * AutoMovieArchetypeUnits.INCH,
  },
  "8.5x33.5": {
    width: 8.5 * AutoMovieArchetypeUnits.INCH,
    length: 33.5 * AutoMovieArchetypeUnits.INCH,
    wheelbase: 15 * AutoMovieArchetypeUnits.INCH,
  },
} satisfies Readonly<
  Record<string, Readonly<Record<"width" | "length" | "wheelbase", number>>>
>;
