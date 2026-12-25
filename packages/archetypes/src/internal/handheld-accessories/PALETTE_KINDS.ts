import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind. */
export const PALETTE_KINDS: readonly AutoMovieArchetypePalette.Kind[] = kindsOf<AutoMovieArchetypePalette.Kind>(
  {
    palette: true,
    cloth: true,
    ribbon: true,
  },
);
