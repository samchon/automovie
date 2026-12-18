import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalProfile } from "../../physics/IAutoMoviePhysicalProfile";
import type { IAutoMoviePose } from "../../pose/IAutoMoviePose";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieSkeleton } from "../../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieHumanBodyAnthropometry } from "../anthropometry/IAutoMovieHumanBodyAnthropometry";
import type { IAutoMovieHumanBindBone } from "../skeleton/IAutoMovieHumanBindBone";
import type { IAutoMovieHumanBonePlacement } from "../skeleton/IAutoMovieHumanBonePlacement";

/**
 * Type contracts exchanged by AutoMovieHumanCanonicalBody; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanCanonicalBody {
  /** A Human on the canonical rig. */
  export interface IBody {
    /**
     * The canonical rig at its T-pose rest; consumers read it with
     * `AutoMovieCoreHumanoidJointAxes` and
     * `AutoMovieCoreHumanoidRestFrame`.
     */
    skeleton: IAutoMovieSkeleton;

    /**
     * The polygon man's contact and mass profile on the rig's bones, segment
     * frames at the rest.
     */
    profile: IAutoMoviePhysicalProfile;

    /**
     * Every Human joint at the rest, canonical frame, parent before child, with
     * its carrier.
     */
    joints: IJoint[];

    /**
     * The measures the generator resolved that the rig cannot give, metres;
     * `AutoMovieMotionHumanBody.create` takes them into the body's measure.
     */
    anthropometry: IAutoMovieHumanBodyAnthropometry;
  }

  /** One Human joint on the canonical rig. */
  export interface IJoint {
    /** Human joint id, including joints the humanoid vocabulary lacks. */
    bone: string;

    /** Parent Human joint, or null at the root. */
    parent: string | null;

    /** The rig bone that carries this joint rigidly. */
    carrier: AutoMovieHumanoidBone;

    /** Rest joint centre, canonical metres. */
    position: [number, number, number];

    /** Rest tip of a leaf segment, canonical metres; null when children end it. */
    tip: [number, number, number] | null;

    /** Girth radius of the segment leaving the joint, metres. */
    radius: number;

    /** Rest trunk calipers and any independent anatomical height. */
    section?: IAutoMovieHumanBindBone["section"];
    /** Radius at the hand's wrist joint in metres. */
    wristRadius?: number;

    /** A point on the foot's longitudinal heel plane, in canonical metres. */
    heel?: [number, number, number];

    /** The middle of the heel's breadth on its rear plane, canonical metres. */
    heelMiddle?: [number, number, number];

    /** The foot's heel breadth about {@link heelMiddle}, metres. */
    heelBreadth?: number;

    /** The middle of the foot's breadth across the metatarsal heads, canonical metres. */
    ballMiddle?: [number, number, number];

    /** The foot's breadth across the metatarsal heads about {@link ballMiddle}, metres. */
    ballBreadth?: number;
  }

  /** One Human joint's placement under a canonical pose. */
  export interface IPlacement {
    /** Human joint id. */
    bone: string;

    /** World joint centre, canonical metres. */
    position: IAutoMovieVector3;

    /** Rotation from the T-pose rest. */
    rotation: IAutoMovieQuaternion;
  }

  /**
   * A body's display prepared once for repeated poses: the rest bones and the
   * placements in Human's registered frame, as display returns them.
   */
  export interface IDisplay {
    /** Rest bones with their radii, tips and any stock heel planes. */
    bones: IAutoMovieHumanBindBone[];

    /**
     * Place the body under a canonical pose.
     *
     * @param pose A pose of the body's canonical skeleton.
     * @returns Fresh placements in the order of ones.
     */
    posed(pose: IAutoMoviePose): IAutoMovieHumanBonePlacement[];
  }
  /** Required mass and identity for canonical body preparation. */
  export interface IPrepareOptions {
    /**
     * Required body mass in kilograms, forwarded to canonical physical-profile
     * construction; this preparation supplies no default.
     */
    mass: number;
    /**
     * Required skeleton/profile identity used by downstream rig and motion
     * consumers; this preparation supplies no default.
     */
    id: string;
  }
}
