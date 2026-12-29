import type { IAutoMovieEnvironmentContents } from "./IAutoMovieEnvironmentContents";

/**
 * What stands in one frame.
 *
 * A content states its own data only. It holds no id and no place, so one value
 * can stand in several entries. External packages may augment
 * {@link IAutoMovieEnvironmentContents} to add custom content kinds (#8827).
 */
export type IAutoMovieEnvironmentContent =
  IAutoMovieEnvironmentContents[keyof IAutoMovieEnvironmentContents];
