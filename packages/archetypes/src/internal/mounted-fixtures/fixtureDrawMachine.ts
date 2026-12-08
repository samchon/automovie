import type { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Units of the recorded machine dimensions.
 */
export const fixtureDrawMachine: Readonly<
  Record<
    AutoMovieArchetypeMachine.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
