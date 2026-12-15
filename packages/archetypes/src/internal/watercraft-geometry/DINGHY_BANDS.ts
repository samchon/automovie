import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDinghy } from "../../vehicles/water/AutoMovieArchetypeDinghy";
import { DINGHY_HULL_SOURCE } from "./DINGHY_HULL_SOURCE";
import { DINGHY_RIG_SOURCE } from "./DINGHY_RIG_SOURCE";

/**
 * Fixed reference hull envelope and estimated complete mass.
 *
 * The 82 kg includes the published 73 kg hull and a staged 9 kg rig.
 */
export const DINGHY_BANDS: Readonly<
  Record<AutoMovieArchetypeDinghy.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(3.64, 3.64, DINGHY_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.metres(1.42, 1.42, DINGHY_HULL_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    82,
    82,
    `${DINGHY_HULL_SOURCE}. Published hull 73 kg with provisional 9 kg rig (${DINGHY_RIG_SOURCE}).`,
    true,
  ),
};
