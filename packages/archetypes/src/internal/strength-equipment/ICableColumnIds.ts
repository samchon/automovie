import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";

/** The joints and the grip of one column of a cable machine. */
export type ICableColumnIds = Readonly<
  Record<
    "carriage" | "aim" | "draw" | "stack" | "grip",
    AutoMovieArchetypeCableMachine.Affordance
  >
>;
