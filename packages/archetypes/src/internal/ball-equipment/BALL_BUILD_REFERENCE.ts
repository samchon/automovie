import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";

/**
 * The figure of each size that a rule bounds on one side only, where its author
 * states none: estimated at the rule's own bound.
 */
export const BALL_BUILD_REFERENCE: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBall.Kind,
      Readonly<Partial<Record<AutoMovieArchetypeBall.Dimension, number>>>
    >
  >
> = {
  golf: { diameter: 0.04267, mass: 0.04593 },
  bowling: { mass: 16 * AutoMovieArchetypeUnits.POUND },
};
