/** The moving assembly's inertia and dry friction about a single hinge. */
export interface IAutoMovieHingeResistance {
  /** Positive moment of inertia about the hinge axis, in kg m². */
  inertia: number;

  /** Nonnegative opposing torque in N m. At rest it is the breakaway threshold. */
  frictionTorque: number;
}
