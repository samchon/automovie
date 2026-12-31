import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** Eased board finish shared across storage casework panels. */
export const STORAGE_BOARD_FINISH: AutoMovieArchetypeFinish.Drawing =
  AutoMovieArchetypeFinish.eased({ edge: 0.08 });

/** Turned solid rod finish shared across storage pull bars and feet. */
export const STORAGE_ROD_FINISH: AutoMovieArchetypeFinish.Drawing =
  AutoMovieArchetypeFinish.turned({
    meridian: [
      [0.86, 0],
      [0.96, 0.03],
      [1, 0.08],
      [1, 0.92],
      [0.96, 0.97],
      [0.86, 1],
    ],
  });
