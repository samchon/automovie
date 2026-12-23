import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolvedBones } from "../../../pose/IAutoMovieResolvedBones";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanBody } from "../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";

/**
 * A target's world point and outward normal at a film second: a person's
 * region, the performer's own, a prop's point, a point of the world or of the
 * performer's frame, or the virtual opponent of no target.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanPerformanceAim {
  /** A target's resolved world point and outward normal at a film second. */
  export interface IResult {
    /** Resolved target point in world metres. */
    point: IAutoMovieVector3;
    /** Resolved target's outward surface normal in world coordinates. */
    normal: IAutoMovieVector3;
  }

  /**
   * The aiming person, fixed for them (`aim`): their body, their subject and
   * the stage that reads their bones on a posture of theirs.
   */
  export interface IOwn {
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
     * bone when absent), on a posture of theirs.
     */
    prepareBones: (
      requested?: readonly AutoMovieHumanoidBone[],
    ) => (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones;

    /** Their subject id. */
    subject?: string;
  }
}
