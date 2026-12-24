import type { IAutoMovieProficiency } from "./IAutoMovieProficiency";

/**
 * Proficiency by a named level.
 *
 * @todo Waits for the engine to play any declaration with changed parameter
 *   values. Then a named set of those values replaces this type.
 */
export interface IAutoMovieProficiencyLevel
  extends IAutoMovieProficiency.IOverrides {
  /** Discriminant of the named level. */
  type: "level";

  /** A named level. */
  level: IAutoMovieProficiency.Level;

  /** Never present: a named level states no continuous value. */
  p?: never;
}
