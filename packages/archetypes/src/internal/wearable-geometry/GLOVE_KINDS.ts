import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const GLOVE_KINDS: readonly AutoMovieArchetypeGlove.Kind[] = kindsOf<AutoMovieArchetypeGlove.Kind>(
  {
    fielder: true,
    catcher: true,
  },
);
