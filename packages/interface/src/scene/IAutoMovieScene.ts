import type { IAutoMovieScenePerformed } from "./IAutoMovieScenePerformed";
import type { IAutoMovieSceneStaged } from "./IAutoMovieSceneStaged";

/**
 * One named scene that shots look at: a performance or a staging.
 *
 * Film selects an occurrence without changing what moves in it.
 *
 * @todo Waits until every scene names a staging. Then the form with a
 *   performance goes, and this type is the staged one.
 */
export type IAutoMovieScene = IAutoMovieScenePerformed | IAutoMovieSceneStaged;
