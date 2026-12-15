/** The `kind: "pass"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintPass {
  /** The curve passes through the datum. */
  kind: "pass";
  /** Name of the previously declared datum that constrains this curve. */
  datum: string;
}
