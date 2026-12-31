import type { IAutoMovieModelYieldCord } from "../model/declaration/IAutoMovieModelYieldCord";
import type { IAutoMovieModelYieldSheet } from "../model/declaration/IAutoMovieModelYieldSheet";
import type { IAutoMovieModelYieldSqueeze } from "../model/declaration/IAutoMovieModelYieldSqueeze";

/**
 * How a leaf gives way under load: a cord, a sheet, or a filling that sinks where it is pressed.
 *
 * It states the matter alone. What holds the leaf and what lies on it follows from the joins of
 * the assembly that uses it. A cord or a sheet is fast at every one of its ports that a `fixed`
 * join leads to, and a part that a `fixed` join sets on one of its ports goes along with that
 * place. A cord or sheet without a holding join lies loose. An edge run
 * pins the whole segment in place of the port origin.
 */
export type IAutoMoviePartYield =
  | Omit<IAutoMovieModelYieldCord, "held" | "carries">
  | Omit<IAutoMovieModelYieldSheet, "held" | "carries">
  | IAutoMovieModelYieldSqueeze;
