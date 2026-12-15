import type { IAutoMovieHumanArmCurveSpec } from "./IAutoMovieHumanArmCurveSpec";

/** The `kind: "perimeter"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintPerimeter {
  /** The closed curve's perimeter equals the tape. */
  kind: "perimeter";
  /** Required geometric distance or arc length, millimetres. */
  length: number;
  /** Measurement or construction provenance for this required distance. */
  source: IAutoMovieHumanArmCurveSpec.ISource;
}
