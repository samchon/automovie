/**
 * The forces and moments that contacts can give together.
 *
 * Each vector has six parts: the force along x, y and z in the unit of force, then the
 * moment about x, z and y in the unit of force times that of length. The moment about the
 * upright line comes last, because it alone is not linear in the movement.
 */
export interface IWrenchCone {
  /** Unit vectors whose sums with factors of 0 and above are all that contacts give, beside `rest`. */
  readonly ways: readonly (readonly number[])[];

  /** What the contacts give when each holds on as far as it can. */
  readonly rest: readonly number[];

  /** Unit directions that no contact gives, and holds or limited contacts do. */
  readonly equal: readonly (readonly number[])[];

  /** Unit directions that nothing gives. */
  readonly ends: readonly (readonly number[])[];

  /**
   * Whether nothing gives a moment about the upright line. It is told and not asked,
   * because it hangs on how the bodies turn.
   */
  readonly loose: boolean;

  /** Unit normals of the planes that were found so far. All of the cone lies below them. */
  readonly planes: (readonly number[])[];
}
