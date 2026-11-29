import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieJointCoupling } from "./IAutoMovieJointCoupling";
import type { IAutoMovieJointInterlock } from "./IAutoMovieJointInterlock";
import type { IAutoMovieJointLimit } from "./IAutoMovieJointLimit";

/**
 * How a link moves relative to its parent: not at all, about one axis, along
 * one axis, or about its origin.
 *
 * The variants follow URDF's joint types and MuJoCo's hinge, slide and ball
 * joints. A `revolute` joint turns degrees about `axis` by the right-hand rule
 * within its range (a hinge, a knob, a knee); a `continuous` joint turns
 * without bound (a road wheel's spin, a crank, a revolving door); a `prismatic`
 * joint slides metres along `axis` (a drawer, a button, a pedal, a suspension
 * strut, an elevator car); a `spherical` joint turns freely about its origin
 * within its rotational limit (a shoulder, a hip, an oarlock); a `fixed` joint
 * has no value. Axes are unit vectors in the link's rest frame. A coupled
 * joint's value comes from its leader and is set directly only through a
 * reversible coupling.
 */
export type IAutoMovieJoint =
  | IAutoMovieJoint.IFixed
  | IAutoMovieJoint.IRevolute
  | IAutoMovieJoint.IContinuous
  | IAutoMovieJoint.IPrismatic
  | IAutoMovieJoint.ISpherical;

/** The variants of {@link IAutoMovieJoint}. */
export namespace IAutoMovieJoint {
  /** A rigid weld to the parent. */
  export interface IFixed {
    /** The variant. */
    type: "fixed";
  }

  /** One bounded rotational degree of freedom. */
  export interface IRevolute {
    /** The variant. */
    type: "revolute";

    /** The unit axis in the link's rest frame. */
    axis: IAutoMovieVector3;

    /** The allowed turn, degrees, from the rest transform. */
    limit: IAutoMovieJointLimit.IRange;

    /** The joint that sets this one's value; set on its own when absent. */
    coupling?: IAutoMovieJointCoupling;

    /**
     * The joint that must allow this one to move (a bolt, a lock, a safety);
     * free whenever absent.
     */
    interlock?: IAutoMovieJointInterlock;
  }

  /** One unbounded rotational degree of freedom. */
  export interface IContinuous {
    /** The variant. */
    type: "continuous";

    /** The unit axis in the link's rest frame. */
    axis: IAutoMovieVector3;

    /** The joint that sets this one's value; set on its own when absent. */
    coupling?: IAutoMovieJointCoupling;

    /**
     * The joint that must allow this one to move (a bolt, a lock, a safety);
     * free whenever absent.
     */
    interlock?: IAutoMovieJointInterlock;
  }

  /** One translational degree of freedom. */
  export interface IPrismatic {
    /** The variant. */
    type: "prismatic";

    /** The unit axis in the link's rest frame. */
    axis: IAutoMovieVector3;

    /** The allowed travel, metres, from the rest transform. */
    limit: IAutoMovieJointLimit.IRange;

    /** The joint that sets this one's value; set on its own when absent. */
    coupling?: IAutoMovieJointCoupling;

    /**
     * The joint that must allow this one to move (a bolt, a lock, a safety);
     * free whenever absent.
     */
    interlock?: IAutoMovieJointInterlock;
  }

  /** Three rotational degrees of freedom about the link's origin. */
  export interface ISpherical {
    /** The variant. */
    type: "spherical";

    /**
     * The local axes the joint's flexion, abduction and twist readings turn
     * about, in the link's rest frame.
     */
    axes: IAutoMovieJointAxes;

    /** The rotational limit; `free` for none. */
    limit: IAutoMovieJointLimit.IRotation;

    /**
     * Axes this joint may not turn about, as Unreal's full-body IK locks a
     * bone's rotation per axis; none when absent.
     */
    locked?: ("flexion" | "abduction" | "twist")[];
  }
}
