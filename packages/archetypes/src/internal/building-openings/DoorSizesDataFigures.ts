import type { AutoMovieArchetypeDoor } from "../../architecture/AutoMovieArchetypeDoor";

/**
 * One read size's figures, metres.
 */
export type DoorSizesDataFigures = Readonly<
  Partial<Record<AutoMovieArchetypeDoor.Dimension, number>>
>;
