import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
  IAutoMovieRigRelation,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Prove what the parts of a rig keep to each other, without a motion. */
export namespace AutoMovieKinematicsRigAsking {
  /** What is asked. */
  export interface IProps {
    /** The rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** What shall hold. Absent, the relations that the rig states. */
    readonly relations?: readonly IAutoMovieRigRelation[];

    /**
     * Narrower ranges for some coordinates. The others keep those of the rig, and a
     * turn without a range is a full circle.
     */
    readonly within?: readonly IWithin[];

    /**
     * Greatest number of poses for each relation.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly most: number;
  }

  /** A range for one coordinate. */
  export interface IWithin {
    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Its values. */
    readonly range: IAutoMovieRigRange;
  }

  /** What was found for one relation. */
  export interface IAnswer {
    /** Id of the relation. */
    readonly relation: string;

    /** `met` only with a proof over all values. */
    readonly outcome: IAutoMovieStagingOutcome;

    /** The worst place that was found, or `null` when it holds. */
    readonly worst: IWorst | null;

    /**
     * With one coordinate that counts: its values around the rest value for which
     * the relation is proven. `null` with several, or when it fails at rest.
     */
    readonly proven: IWithin | null;
  }

  /** One pose in which a relation fails. */
  export interface IWorst {
    /** Link or solid of one side. */
    readonly a: string;

    /** Link or solid of the other side. */
    readonly b: string;

    /** Values of the coordinates that count. */
    readonly at: readonly IValue[];

    /** Metres that are there, negative for a depth. */
    readonly distance: number;
  }

  /** The value of one coordinate. */
  export interface IValue {
    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Degrees or metres. */
    readonly value: number;
  }

  /**
   * Answer whether relations hold over the ranges of the joints.
   *
   * Only the joints between both sides count, so a part that is far from the
   * question costs nothing. All their values are covered together, not one after
   * another with the others at rest. Coordinates that are tied by a coupling or a
   * share move as one.
   *
   * With one joint the answer also gives the range that is proven, which an author
   * may state as the range of the joint. With many joints a proof can need more
   * poses than `most`, and the answer is then `undecided` with the worst place
   * that was seen, and not `met`.
   *
   * It gives no pose. A pose is a staging of its own or a sweep of the rig. It
   * refuses a slide without a range and names that the rig does not have. The cost
   * doubles with each halving of each joint that counts.
   */
  export function ask(props: IProps): IAutoMovieStagingResult<readonly IAnswer[]> {
    // @todo Find the joints between both sides, bound their motion and prove the
    // distances over the box of their ranges. Models state ranges and clearances of
    // their parts, and nothing else can prove them without a motion.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsRigAsking.ask", props);
  }
}
