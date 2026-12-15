import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRelayBaton } from "../../sport/equipment/AutoMovieArchetypeRelayBaton";
import { RELAY_BATON_RULE_SOURCE } from "./RELAY_BATON_RULE_SOURCE";

/** The band of each relay baton dimension. */
export const RELAY_BATON_BANDS: Readonly<
  Record<AutoMovieArchetypeRelayBaton.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.28,
    0.3,
    `${RELAY_BATON_RULE_SOURCE}: 0.28 to 0.30 m long`,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.038,
    0.042,
    `${RELAY_BATON_RULE_SOURCE}: an outside diameter of 40 mm +/- 2 mm`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.05,
    0.07,
    `${RELAY_BATON_RULE_SOURCE}: not less than 50 g; the rule sets no upper end, and no maker's weight was read`,
    true,
  ),
};
