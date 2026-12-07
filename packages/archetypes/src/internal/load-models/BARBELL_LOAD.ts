import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/**
 * The load on each side. An estimate of the range a film stages, not a rule.
 */
export const BARBELL_LOAD: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "kg",
  0,
  100,
  "an estimate of the range a scene loads; the rule's heaviest disc is 25 kg and a side takes several",
  true,
);
