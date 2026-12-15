import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "extremum"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintExtremum {
  /**
   * The curve's extremum along the unit `axis` (spec frame) on the
   * parameter `interval` lies at the named datum: `sense` "max" means no
   * point of the interval reaches farther along `axis` than the datum,
   * "min" the reverse. `value` is the datum's coordinate along `axis`
   * from the frame origin, calibration mm.
   */
  kind: "extremum";
  /** Name of the previously declared datum that constrains this curve. */
  datum: string;
  /**
   * Direction along which the extremum or monotonicity is tested in the
   * declared frame.
   */
  axis: AutoMovieVector3Tuple;
  /** Which extremum or direction of monotonic change the curve must have. */
  sense: "max" | "min";
  /** Required coordinate along the declared constraint axis, millimetres. */
  value: number;
  /**
   * Inclusive interval of the curve's declared parameter on which this
   * constraint applies.
   */
  interval: [number, number];
}
