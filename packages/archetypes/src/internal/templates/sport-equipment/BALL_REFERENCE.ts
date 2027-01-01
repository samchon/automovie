import type { AutoMovieArchetypeBall } from "../../../templates/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const BALL_REFERENCE: Readonly<Partial<Record<AutoMovieArchetypeBall.Kind, Readonly<Partial<Record<AutoMovieArchetypeBall.Dimension, number>>>>>> = {
  golf: { diameter: 0.04267, mass: 0.04593 },
  bowling: { mass: 16 * AutoMovieArchetypeUnits.POUND },
};
