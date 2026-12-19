import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";

/**
 * Feasible range of an author's value that is never drawn, such as the energy
 * that breaks a pane: a given value outside it is refused under its own name,
 * and an absent one stays absent.
 */
export interface IAutoMovieModelLimit {
  /** Lower bound in `unit`, or null when unbounded below. */
  minimum: number | null;

  /** Upper bound in `unit`, or null when unbounded above. */
  maximum: number | null;

  /** Excluded finite bounds; both are included when absent. */
  open?: "minimum" | "maximum" | "both";

  /** Measurement unit of both bounds. */
  unit: AutoMovieModelUnit;

  /** Measurement, reference or physical law the range comes from. */
  source: string;
}
