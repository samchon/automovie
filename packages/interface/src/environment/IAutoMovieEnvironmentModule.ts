import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieEnvironmentContent } from "./declaration/IAutoMovieEnvironmentContent";
import type { IAutoMovieEnvironmentPassage } from "./declaration/IAutoMovieEnvironmentPassage";

/**
 * A definition that an environment places.
 *
 * It only states what stands there. The environment compiler computes every
 * frame, model and record from it, so one definition can stand in many places.
 *
 * @param seed Draws the choices that its author left open: an integer derived
 *   from the recipe's seed and the item's id, or undefined for the defaults.
 * @returns What stands there, or why the definition cannot be read.
 */
export type IAutoMovieEnvironmentModule<
  Content extends IAutoMovieEnvironmentContent | IAutoMovieEnvironmentPassage =
    | IAutoMovieEnvironmentContent
    | IAutoMovieEnvironmentPassage,
> = (seed?: number) => IAutoMovieResult<Content, IAutoMovieError, null>;
