import type { IAutoMovieEffector } from "../../entity/IAutoMovieEffector";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelRig } from "./IAutoMovieModelRig";

/**
 * What motion laws read of a body that moves itself: its link vocabulary, its
 * root and where it touches the world.
 *
 * The compiler derives the rest of `IAutoMovieEntity` from the model: one link
 * for each joint, under the joint's id, with the parts it carries and their mass,
 * and every site on the link that moves it.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMovieModelEntity {
  /**
   * The skeleton profile its joint ids instantiate, such as `quadruped`; none
   * when absent.
   */
  profile?: string;

  /**
   * The part whose frame the root link has and whose id it takes. Absent, the
   * root link is `root`, in the model's own frame.
   */
  root?: string;

  /** Where it touches the world. */
  effectors: readonly IAutoMovieModelEntity.IEffector[];

  /**
   * What a staging needs of its rig beside what follows from the parts. The model's own
   * `rig` says the same for any model and stands in its place, member by member.
   */
  rig?: IAutoMovieModelRig;
}
export namespace IAutoMovieModelEntity {
  /**
   * A place that touches the world. The joint that carries the anchor's part
   * carries it too.
   */
  export interface IEffector extends Pick<
    IAutoMovieEffector,
    "id" | "kind" | "side"
  > {
    /** The contact frame at rest, `+Y` out of the contact. */
    at: IAutoMovieModelAnchor;

    /**
     * No fault where the `touch` of `at` finds no corner that reaches the floor: a
     * body whose legs are too long to sit has no contact to sit on. The effector is
     * left out either way. Absent, a finding tells it.
     */
    optional?: true;

    /**
     * The joints an inverse-kinematic solve may turn to place it, the root-most
     * first and the one that carries it last; empty when no solve places it.
     */
    chain: readonly string[];

    /** The joint a gait folds at mid-swing, such as a carpus or hock. */
    swingFold?: Readonly<IAutoMovieEffector.ISwingFold>;
  }
}
