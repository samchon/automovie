/**
 * Compliance of each lattice constraint family, the inverse of its stiffness,
 * in metres per newton: how far a constraint gives under a newton of force.
 *
 * The extended position-based solver (XPBD: Macklin, Müller and Chentanez 2016,
 * "XPBD: position-based simulation of compliant constrained dynamics", MIG
 * 2016, pp. 49-54) projects each constraint with its own Lagrange multiplier
 * and this compliance scaled by the step squared, so the stiffness a family
 * shows does not change with the sweep count or the step, unlike the relaxation
 * weights of `IAutoMovieSoftStiffness`. Zero is a rigid constraint: an
 * inextensible cord, a sheet that does not stretch.
 *
 * @todo Waits for the engine to solve every deformable body from a material in
 *   physical units. Then that material replaces this type.
 */
export interface IAutoMovieSoftCompliance {
  /**
   * Row and column neighbours: a cord's or a sheet's stretch, metres per
   * newton; not negative.
   *
   * @minimum 0
   */
  structural: number;

  /**
   * Diagonal neighbours: a sheet's shear, metres per newton; not negative.
   *
   * @minimum 0
   */
  shear: number;

  /**
   * Second neighbours along a row or column: bending in distance form, metres
   * per newton; not negative. A sheet with `dihedral` does not project it.
   *
   * @minimum 0
   */
  bend: number;

  /**
   * A sheet's bending as dihedral angle constraints, radians per newton-metre;
   * not negative, and only on a sheet (at least two columns and two rows).
   *
   * Each lattice cell is split into two triangles along its diagonal from `(c,
   * r)` to `(c + 1, r + 1)`. Every edge two triangles share holds the signed
   * angle between them at its rest value, so a sheet curved at rest (a sleeve,
   * a collar) bends as stiffly as a flat one, which the distance form does not.
   * It is the dihedral bend of Jolt Physics (MIT), with the gradients of
   * Bridson, Marino and Fedkiw 2003 ("Simulation of clothing with folds and
   * wrinkles", SCA 2003, section 4), projected with its own multiplier like
   * every compliant family. Absent or null keeps the distance bend.
   *
   * @minimum 0
   */
  dihedral?: number | null;
}
