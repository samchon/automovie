import type { IAutoMovieMotion } from "../motion/schedule/IAutoMovieMotion";
import type { IAutoMovieRestFrame } from "../pose/IAutoMovieRestFrame";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieCapsuleProxy } from "./IAutoMovieCapsuleProxy";

/** Data and callback contracts shared by the ValidateGroundContact operations. */
export namespace IAutoMovieValidateGroundContact {
  /**
   * Sample FK and compare configured foot points and valid capsule endpoints to
   * scalar/height-source ground minus tolerance.
   */
  export interface IProps {
    /** Motion clip to sample. */
    motion: IAutoMovieMotion;

    /** Skeleton used for forward kinematics. */
    skeleton: IAutoMovieSkeleton;

    /** Bones treated as ground-contact points. Defaults to both humanoid feet. */
    footBones?: readonly AutoMovieHumanoidBone[];

    /**
     * Whole-body capsule proxies swept against the ground. Each is a `from →
     * to` bone segment with a radius. Its lowest surface point, `min(from.y,
     * to.y) − radius`, must stay above the ground. It is sampled per endpoint
     * against a heightfield, so a hand, hip, elbow or prop clipping through the
     * floor is reported. A capsule on a missing or detached bone is a `type`
     * error. Omit to check only `footBones`.
     */
    capsules?: readonly IAutoMovieCapsuleProxy[];

    /** Ground height: plane scalar or `(x, z) → y` source. Defaults to `0`. */
    groundY?: number | ((x: number, z: number) => number);

    /** Allowed penetration depth before violation. Defaults to `0`. */
    tolerance?: number;

    /** Samples per second used by the validator. Defaults to `24`. */
    sampleRate?: number;

    /** JSON path of the motion being checked. Defaults to `$input`. */
    path?: string;

    /** Optional clinical-axis remap for rigs authored in semantic axes. */
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

    /** Optional rest-frame remap for clinical authoring. */
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

    /**
     * Marker that opts the clip out of the ground-contact expectation. Set it
     * for a deliberate pass-through, such as a phasing ghost or a stylized
     * float, to suppress the matching warnings.
     */
    physicsIntent?: string;
  }
}
