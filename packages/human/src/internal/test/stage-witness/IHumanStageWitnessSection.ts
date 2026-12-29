import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Independent physical cross-section law for slope, curvature and ring-shift checks.
 *
 * All coordinates and radii are in metres in the skin frame. Angles increase
 * from `uAxis` toward `vAxis` around `normal`.
 */
export interface IHumanStageWitnessSection {
  readonly feature: string;
  readonly side: "left" | "right" | "midline";
  readonly origin: AutoMovieVector3Tuple;
  readonly normal: AutoMovieVector3Tuple;
  readonly uAxis: AutoMovieVector3Tuple;
  readonly vAxis: AutoMovieVector3Tuple;
  /** Independent analytic radius law `r(angle)` in metres around `origin`. */
  readonly expectedRadius?: (angle: number) => number;
  /** Independent expected centroid of the sliced loop in metres. */
  readonly expectedCenter?: AutoMovieVector3Tuple;
  /** Optional physical radius in metres around `origin` limiting the slice to this anatomical region (excluding distant limbs at the same plane). */
  readonly maxRadius?: number;
  /** Maximum allowed physical position or radial deviation in metres. */
  readonly positionTolerance: number;
  /** Maximum allowed smooth radial slope magnitude `|dr/dtheta|` in m/rad outside creases. */
  readonly slopeTolerance?: number;
  /** Maximum allowed smooth radial second-derivative magnitude `|d2r/dtheta2|` in m/rad^2 outside creases. */
  readonly curvatureTolerance?: number;
  /** Maximum allowed smooth slope or curvature difference between coarse and fine spacings. */
  readonly spacingStabilityTolerance?: number;
  /** Declared intentional creases or folds excluded from smooth-join checks. */
  readonly creases?: readonly {
    readonly angle: number;
    readonly halfWidth: number;
  }[];
}
