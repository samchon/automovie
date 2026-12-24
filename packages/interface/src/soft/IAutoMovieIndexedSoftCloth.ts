import type { IAutoMovieSoftBodyDomain } from "./IAutoMovieSoftBodyDomain";
import type { IAutoMovieSoftSolver } from "./IAutoMovieSoftSolver";

/**
 * A sewn cloth surface with stable physical particle indices.
 *
 * @todo Waits for the engine to simulate one deformable body of dimension one,
 *   two or three on any mesh. Then that one body replaces this type.
 */
export interface IAutoMovieIndexedSoftCloth extends Omit<
  IAutoMovieSoftBodyDomain,
  "aerodynamics" | "lattice" | "pressure" | "rest" | "mass" | "skin" | "solver" | "tethers"
> {
  /** Distinguishes an indexed panel from a row-major lattice. */
  type: "indexed-cloth";

  /** One packed world-space xyz triple per physical particle, in metres. */
  rest: number[];

  /** One strictly positive mass in kilograms per physical particle. */
  mass: number[];

  /**
   * Oriented triangle triples over the particle indices. Edges shared by two
   * triangles have opposite winding, and each particle belongs to a triangle.
   * A seam uses the same physical indices on both sides. Distinct indices
   * remain distinct even when their positions coincide. The triangle budget
   * is twice the solver's soft particle cap.
   */
  indices: number[];

  /** Packed material UV pairs by particle. Absent coordinates read as zero. */
  uvs?: number[];

  /**
   * One physical particle on each named boundary cycle. The cycle starts at
   * that particle and follows the winding of the faces. None is named when
   * absent.
   */
  rims?: Readonly<Record<string, number>>;

  /** Fixed-step integration with an XPBD distance constraint on every edge. */
  solver: IAutoMovieIndexedSoftCloth.ISolver;
}

/** Numerical settings for an indexed cloth surface. */
export namespace IAutoMovieIndexedSoftCloth {
  /**
   * Edge stretch and shear both follow from the three rest lengths of a
   * triangle. A shared edge may also constrain the rest fold angle.
   */
  export interface ISolver extends Omit<
    IAutoMovieSoftSolver,
    "compliance" | "stiffness"
  > {
    /** Edge length compliance in metres per newton. */
    stretchCompliance: number;

    /** Optional angular compliance of interior edges. */
    dihedralCompliance?: number;
  }
}
