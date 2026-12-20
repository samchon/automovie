import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { LOAD_CONTENTS } from "./LOAD_CONTENTS";

/** Staged payload limits. Authors supply the actual dimensions and tare. */
export const LOAD_BANDS = {
  crate: {
    load: AutoMovieArchetypeBand.of("kg", 0, LOAD_CONTENTS, "Crate payload limit for this production."),
  },
  sack: {
    load: AutoMovieArchetypeBand.of("kg", 0, 0, "A sack already includes its contents."),
  },
} as const;
