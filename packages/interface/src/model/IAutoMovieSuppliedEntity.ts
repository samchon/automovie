import type { IAutoMovieEntity } from "../entity/IAutoMovieEntity";
import type { IAutoMovieRigCoupling } from "../rig/IAutoMovieRigCoupling";
import type { IAutoMovieRigJoint } from "../rig/IAutoMovieRigJoint";
import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";

/**
 * An entity that comes from outside, with the joints between its links.
 *
 * A model that is declared here needs none, because its links follow from its own
 * joints.
 */
export interface IAutoMovieSuppliedEntity extends IAutoMovieEntity {
  /**
   * The joints, in any order. The link that a joint moves gives the joint its name.
   *
   * A link whose joint has no axis moves with the link before it and is no link of the
   * compiled model. Its bodies, its sites and the ends that begin at it go to that one.
   */
  readonly joints: readonly IAutoMovieSuppliedEntity.IJoint[];

  /** What the coordinates of the joints owe each other. Absent, nothing. */
  readonly couplings?: readonly IAutoMovieRigCoupling[];

  /** The chains by which it reaches, from a link to a site. Absent, none is stated. */
  readonly ends?: readonly IAutoMovieModelProducts.IStatedEnd[];
}
export namespace IAutoMovieSuppliedEntity {
  /** A joint that is named by the link it moves. */
  export type IJoint = Omit<IAutoMovieRigJoint, "breaks" | "id">;
}
