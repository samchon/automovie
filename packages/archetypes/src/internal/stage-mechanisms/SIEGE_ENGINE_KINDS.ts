import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const SIEGE_ENGINE_KINDS: readonly AutoMovieArchetypeSiegeEngine.Kind[] = kindsOf<AutoMovieArchetypeSiegeEngine.Kind>(
  {
    trebuchet: true,
    mangonel: true,
  },
);
