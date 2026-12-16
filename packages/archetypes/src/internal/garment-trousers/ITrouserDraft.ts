import type { AutoMovieArchetypeTrousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserPanel } from "./ITrouserPanel";

export interface ITrouserDraft extends AutoMovieArchetypeTrousers.IDraft {
  readonly quarters: readonly ITrouserPanel[];
}
