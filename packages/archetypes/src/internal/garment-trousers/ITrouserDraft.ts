import type { AutoMovieHumanSide } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserPanel } from "./ITrouserPanel";

export interface ITrouserDraft extends AutoMovieArchetypeTrousers.IDraft {
  readonly quarters: readonly ITrouserPanel[];
  /** Finished leg circumference through the fork on each side. */
  readonly forks: Readonly<Record<AutoMovieHumanSide, number>>;
}
