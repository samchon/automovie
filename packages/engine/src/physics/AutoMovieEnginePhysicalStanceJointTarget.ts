import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePhysicalStanceJointTargetCompute } from "../internal/physical-stance/preparePhysicalStanceJointTargetCompute";
import { swingPhysicalStanceJointTarget } from "../internal/physical-stance/swingPhysicalStanceJointTarget";

/** The input and result of {@link AutoMovieEnginePhysicalStanceJointTarget}. */
export namespace AutoMovieEnginePhysicalStanceJointTarget {
  /**
   * Prepare one joint motor's relative target by its role in the stance.
   *
   * - `planted`: the foot holds a world orientation, latched at stance start
   *   so a leaning shank cannot tip the sole (Coros et al. 2010, 3.3), or
   *   the authored level one while swinging (Pratt et al., M2V2, VII-D1).
   * - `hip`: a stance leg's first joint holds the trunk upright over the
   *   actual thigh, SIMBICON's `τ_A = -τ_torso - τ_B` (Yin et al. 2007,
   *   3.2); only the hips can turn the pelvis against the thighs.
   * - `posture`: the goal pose refit to the present footholds (TSID), never
   *   one latched at a landing, which would ratchet the stance's shape.
   *
   * The target is `inv(P) C` for the desired anchor frames `P` and `C`, and
   * its velocity the child's spin less the parent's, in `P`.
   *
   * @param frames The joint's anchor frames.
   * @returns The reader of the relative rotation and angular velocity, in the
   *   parent's anchor frame.
   * @returns The reader of the relative rotation and the relative angular
   *   velocity, in the parent's anchor frame, from the role, the actual and goal
   *   rotations and spins, and the role's own reference.
   */
  export function prepareCompute(
    frames: IFrames,
  ): (input: IInput) => IResult {
    return preparePhysicalStanceJointTargetCompute(frames);
  }
  /**
   * Remove a rotation's twist about a unit axis.
   *
   * With `q = s t` and `t` the twist, the swing is `s = q t⁻¹`.
   *
   * @param q The rotation.
   * @param axis The axis, unit length.
   * @returns The swing, whose axis is perpendicular to the given one.
   */
  export function swing(
    q: IAutoMovieQuaternion,
    axis: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    return swingPhysicalStanceJointTarget(q, axis);
  }

  /** A joint's rotations and spins, world. */
  export interface IPair {
    /** The parent body's world rotation. */
    parent: IAutoMovieQuaternion;

    /** The child body's world rotation. */
    child: IAutoMovieQuaternion;

    /** The parent's angular velocity, radians per second. */
    parentSpin: IAutoMovieVector3;

    /** The child's angular velocity, radians per second. */
    childSpin: IAutoMovieVector3;
  }

  /** A planted foot's carrier joint. */
  export interface IPlanted extends IBase {
    /** The role. */
    role: "planted";

    /** The foot's world rotation latched when its stance began. */
    latched: IAutoMovieQuaternion;
  }

  /** A stance leg's first joint. */
  export interface IHip extends IBase {
    /** The role. */
    role: "hip";

    /** The parent's intended world rotation and angular velocity. */
    intended: IHipIntended;

    /** The unit world axis the hip strategy frees the trunk about, if any. */
    release?: IAutoMovieVector3;
  }

  /** The parent's intended world attitude a stance hip holds. */
  export interface IHipIntended {
    /** The parent's intended world rotation. */
    rotation: IAutoMovieQuaternion;

    /** The parent's intended angular velocity, radians per second. */
    spin: IAutoMovieVector3;
  }

  /** Any other joint. */
  export interface IPosture extends IBase {
    /** The role. */
    role: "posture";
  }

  /** One joint's role and references. */
  export type IInput = IPlanted | IHip | IPosture;

  /** The motor's reference. */
  export interface IResult {
    /** The child's anchor frame relative to the parent's. */
    target: IAutoMovieQuaternion;

    /** The child's spin relative to the parent's anchor frame, rad/s. */
    velocity: IAutoMovieVector3;
  }

  /** A joint's anchor frames. */
  export interface IFrames {
    /** The joint's anchor rotation on the parent, in its body frame. */
    parentFrame: IAutoMovieQuaternion;

    /** The joint's anchor rotation on the child, in its body frame. */
    childFrame: IAutoMovieQuaternion;
  }

  /** What every role reads. */
  export interface IBase {
    /** The bodies as they are. */
    actual: IPair;

    /** The goal pose's bodies. */
    goal: IPair;
  }
}
