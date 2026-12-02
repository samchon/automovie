import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieResolvedBones } from "../pose/IAutoMovieResolvedBones";

/**
 * A target's world point and outward normal at a film second: a person's
 * region, the performer's own, a prop's point, a point of the world or of the
 * performer's frame, or the virtual opponent of no target.
 */
export namespace IAutoMovieMotionHumanPerformanceAim {
  /** A target's resolved world point and outward normal at a film second. */
  export interface IResult {
    /** Resolved target point in world metres. */
    point: IAutoMovieVector3;
    /** Resolved target's outward surface normal in world coordinates. */
    normal: IAutoMovieVector3;
  }

  /** The aiming person's own frame, body and bones (`aim`). */
  export interface IFrame {
    /** Their root, world metres. */
    root: IAutoMovieVector3;

    /** Their heading, degrees about +Y. */
    yaw: number;

    /** The heights of a `none` target's lines, world metres. */
    heights: Record<"low" | "middle" | "high", number>;

    /**
     * A `none` target's distance when it names none, metres: the performer's
     * own arm length, upper arm plus forearm plus hand.
     */
    range: number;

    /** Their body. */
    body: IAutoMovieMotionHumanBody;

    /**
     * Prepare the reader of their bones, at least those `requested` (every
     * bone when absent), as the posture of this frame has them.
     */
    prepareBones: (
      requested?: readonly AutoMovieHumanoidBone[],
    ) => () => IAutoMovieResolvedBones;

    /** Their subject id. */
    subject?: string;
  }
}
