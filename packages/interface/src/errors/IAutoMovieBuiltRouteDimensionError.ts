import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";

/**
 * An authored dimension that prevents route placement.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteDimensionError
  extends IAutoMovieConstraintError {
  /** Admitted dimensions are measured in metres. */
  readonly kind: "range";

  /** A refused dimension blocks the requested route. */
  readonly severity: "error";

  /** The dimension to correct before endpoint placement. */
  readonly path: "$input.radius" | "$input.height";

  /** The authored radius or height in metres. */
  readonly value: number;
}
