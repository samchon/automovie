import type { IAutoMovieEnvironmentContext } from "./IAutoMovieEnvironmentContext";

/**
 * Data and callback contracts shared by the ValidateEnvironmentContext
 * operations.
 */
export namespace IAutoMovieValidateEnvironmentContext {
  /**
   * Validate the read-only world a building is analysed against.
   *
   * An instant whose sun is at or below the reference horizon may not declare a
   * direct beam. Context ids may not collide with building-owned ids. Instant
   * order is validated, not sorted. Directions must be longer than `1e-12` and
   * need not be unit length; units must be `"meter"`; illuminances at or above
   * zero; humidity null or within `[0, 1]`.
   */
  export interface IProps {
    /** Context to check. */
    context: IAutoMovieEnvironmentContext;

    /**
     * Ids the building already owns: elements, spaces, boundaries. A colliding
     * context id is refused; omitted reserves nothing.
     */
    reserved?: readonly string[];
  }
}
