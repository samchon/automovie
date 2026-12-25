import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A part moved by the loop that it closes with its leader: a point that the follower moves
 * and one that the leader moves keep the distance they have at rest, as if a stiff rod
 * joined them.
 *
 * Either joint may turn or slide, and one may ride the other. So a slider turns a crank
 * through a rod, and a point that rests on a rising screw keeps its height `along` +Y. A
 * four-bar linkage is two loops led by its crank: its rocker keeps the coupler's length
 * from the crank's pin, and the coupler, whose hinge rides the crank, keeps its far end at
 * the rocker's length from the rocker's axis.
 *
 * One of the two joints states its range. The other one is followed from rest in small
 * steps, so it stays on the side on which it rests, and the compiled model publishes the
 * places as a table. Where both have one, the leader's is followed, unless the leader
 * rests at a dead centre.
 *
 * At a dead centre, where rod and crank lie in one line, the joint they drive could go
 * either way. Where a stated range goes on from there, the driven joint stands at the last
 * place it reached, and a finding names it. A crank that rests at one leads the other
 * joint, so it states the range.
 *
 * @example
 *   // The crank's pin stays one rod's length from the piston.
 *   const coupling: IAutoMovieModelCouplingLinkage = {
 *     type: "linkage",
 *     id: "connectingRod",
 *     leader: { of: "stroke" },
 *     follower: { of: "crank" },
 *     point: { part: "crank", align: { y: "max" } },
 *     against: { part: "piston" },
 *   };
 *
 * @reference MuJoCo da8449a12f, `mjEQ_CONNECT`, and Drake a09e1934c7,
 *   `AddDistanceConstraint`: the constraint that is solved here ahead of time.
 */
export interface IAutoMovieModelCouplingLinkage {
  /** The variant. */
  readonly type: "linkage";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The joint that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /** The point on a part that the follower moves. */
  readonly point: IAutoMovieModelAnchor;

  /** The point on a part that the leader moves, or on one that stands still. */
  readonly against: IAutoMovieModelAnchor;

  /**
   * A direction in the model's axes at rest, of any length above 0. The two points then
   * keep their distance along it alone and slide freely across it, as a foot does on a
   * plate. Absent, they keep their straight distance.
   */
  readonly along?: IAutoMovieVector3;

  /**
   * How far the distance may be off between two rows of the published table, metres. Each
   * row itself is exact.
   *
   * @exclusiveMinimum 0
   * @default 0.00001
   */
  readonly within?: number;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
