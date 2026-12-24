import type { IAutoMovieSoftAerodynamics } from "./IAutoMovieSoftAerodynamics";
import type { IAutoMovieSoftAnchor } from "./IAutoMovieSoftAnchor";
import type { IAutoMovieSoftCollider } from "./IAutoMovieSoftCollider";
import type { IAutoMovieSoftContact } from "./IAutoMovieSoftContact";
import type { IAutoMovieSoftLattice } from "./IAutoMovieSoftLattice";
import type { IAutoMovieSoftNamedState } from "./IAutoMovieSoftNamedState";
import type { IAutoMovieSoftPressure } from "./IAutoMovieSoftPressure";
import type { IAutoMovieSoftSkin } from "./IAutoMovieSoftSkin";
import type { IAutoMovieSoftSolver } from "./IAutoMovieSoftSolver";
import type { IAutoMovieSoftTethers } from "./IAutoMovieSoftTethers";
import type { IAutoMovieSoftWind } from "./IAutoMovieSoftWind";

/**
 * Independent fixed-lattice, fixed-step position-based cloth domain.
 *
 * A building can bind the domain through {@link IAutoMovieSoftFurnishing}; the
 * solver also accepts domains without architecture ownership.
 *
 * Lattice particles carry mass and velocity; row, column, diagonal and
 * second-neighbour distance constraints resist stretching, shearing and
 * folding, weighted by relaxation stiffness or, when the solver declares
 * compliance, as compliant constraints (XPBD). A sheet may bend through
 * dihedral angles instead (`solver.compliance.dihedral`), `tethers` bound each
 * particle's distance from its nearest anchor, and `skin` ties worn cloth to an
 * actor's bones behind a back stop. With `contact`, colliders exert Coulomb
 * friction. Self-contact uses discrete segment pairs for cords and swept
 * point–triangle and edge–edge pairs for sheets.
 *
 * Particle arrays use row-major index `row * lattice.columns + column`.
 * World-space rest positions supply orientation; lattice axes are not fixed to
 * world axes.
 *
 * Constraint rest lengths come from the authored rest coordinates. Starting
 * from those coordinates with no forces, changed anchor targets or collider
 * projections gives zero distance residual in representable arithmetic; a
 * collider can displace an otherwise unforced rest shape.
 *
 * @todo Waits for the engine to simulate one deformable body of dimension one,
 *   two or three on any mesh. Then that one body replaces this type.
 */
export interface IAutoMovieSoftBodyDomain {
  /** Schema version. */
  version: 1;

  /** Stable identity of this soft-body domain. */
  id: string;

  /** All authored lengths are measured in metres. */
  units: "meter";

  /** Fixed particle lattice. */
  lattice: IAutoMovieSoftLattice;

  /** Fixed-step integration settings and declared budgets. */
  solver: IAutoMovieSoftSolver;

  /**
   * World-space rest position of every particle, `[x, y, z, ...]`, row-major.
   * Length must be exactly `3 * lattice.columns * lattice.rows`.
   *
   * This is the panel's authored shape and, simultaneously, the definition of
   * every constraint's rest length. A pre-folded curtain, a draped runner and a
   * flat sheet are all stated here; the solver never invents a rest shape.
   */
  rest: number[];

  /**
   * Mass of every particle in kilograms, row-major, each strictly positive.
   * Length must be exactly `lattice.columns * lattice.rows`; relative inverse
   * masses determine constraint correction shares.
   */
  mass: number[];

  /**
   * Where the panel is fixed: a curtain's rings on its track, a rug's tacked
   * corner, the seam a cushion cover is sewn along.
   *
   * An anchored particle is a hard boundary condition: it holds its target
   * position exactly and carries zero velocity, so no constraint and no
   * collider can drag it away.
   */
  anchors: IAutoMovieSoftAnchor[];

  /**
   * Named configurations of the anchors: `open` and `closed` for a curtain,
   * `spread` and `folded` for a throw.
   *
   * A named state holds anchor targets for the seek rather than interpolating a
   * keyframe or directly prescribing creases.
   */
  states: IAutoMovieSoftNamedState[];

  /** What the panel may not pass through: the floor, a rail, a sofa arm. */
  colliders: IAutoMovieSoftCollider[];

  /** A deterministic draught, or `null` for still air. */
  wind: IAutoMovieSoftWind | null;

  /**
   * Aerodynamic drag and lift from the air velocity at each sheet triangle's
   * centroid at the start of a fixed step. The triangle's current area,
   * winding and mean vertex velocity determine the load, shared equally
   * among its three particles. One-sided air acts on the face whose normal
   * points upstream. Applies alongside the uniform draught and gas pressure.
   * Requires at least two rows and columns. Absent or null applies no load.
   */
  aerodynamics?: IAutoMovieSoftAerodynamics | null;

  /**
   * An enclosed volume's pressure, as in a balloon. The solver uses the
   * signed closed volume of the wrapped lattice for each pressure impulse.
   * The authored rest volume must be positive. The surface needs at least
   * three columns and two rows for a tube or three rows for a sphere.
   *
   * The inside pressure is the gas amount times its constant and temperature,
   * divided by the current volume. The outside pressure is `ambient`. A step
   * with nonpositive volume applies no pressure impulse.
   */
  pressure?: IAutoMovieSoftPressure | null;

  /**
   * Whether the author is asking for contact of the body with itself.
   *
   * Requires `contact` to project self-contact. A one-wide lattice uses
   * discrete nonadjacent segment tests and skips coincident closest points.
   * A sheet uses a swept pass over its lattice triangles and edges. Each pass
   * refits feature bounds, and later passes can resolve collisions introduced
   * by its corrections. Furnishing lowering reports unsupported when
   * `selfCollision` is requested without contact parameters.
   */
  selfCollision: boolean;

  /**
   * The body's thickness and Coulomb friction for self-contact and friction at
   * every collider. Absent or null keeps the frictionless solve.
   */
  contact?: IAutoMovieSoftContact | null;

  /**
   * Long-range tethers from every free particle to its nearest held anchor.
   * Absent or null tethers nothing.
   */
  tethers?: IAutoMovieSoftTethers | null;

  /**
   * Particles skinned to an actor's bones, for cloth worn on a body. It needs
   * resolved moving boundaries carrying that actor's bones. Absent or null
   * skins nothing.
   */
  skin?: IAutoMovieSoftSkin | null;
}
