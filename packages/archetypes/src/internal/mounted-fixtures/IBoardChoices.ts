import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";

/** The discrete choices a wall board is made by. */
export interface IBoardChoices {
  /** A whiteboard, a blackboard or a notice board. */
  kind: AutoMovieArchetypeBoard.Kind;

  /** One of the kind's standard sizes. */
  size?: AutoMovieArchetypeBoard.Size;
}
