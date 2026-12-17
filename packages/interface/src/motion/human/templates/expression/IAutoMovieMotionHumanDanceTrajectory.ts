import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionClockInstant } from "../../../schedule/IAutoMovieMotionClockInstant";
import type { IAutoMovieMotionHumanArmTarget } from "../../body/IAutoMovieMotionHumanArmTarget";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanDanceFootKey } from "./IAutoMovieMotionHumanDanceFootKey";

/**
 * A keyed dance's whole trajectory: each foot's keys, the
 * hips' world path and heading, the joints above the hips, and the named
 * instants, over the action's seconds.
 */
export interface IAutoMovieMotionHumanDanceTrajectory {
  /** The action's seconds. */
  end: number;

  /** The left foot's keys in time order. */
  left: IAutoMovieMotionHumanDanceFootKey[];

  /** The right foot's keys in time order. */
  right: IAutoMovieMotionHumanDanceFootKey[];

  /**
   * The hips' world point.
   *
   * @param t Action seconds.
   * @returns World metres.
   */
  hips(t: number): IAutoMovieVector3;

  /**
   * The heading.
   *
   * @param t Action seconds.
   * @returns Degrees about +Y.
   */
  yaw(t: number): number;

  /**
   * The joints above the hips.
   *
   * @param t Action seconds.
   * @returns Clinical angles.
   */
  joints(t: number): IAutoMovieMotionHumanPosture["joints"];

  /** The named instants, action seconds. */
  instants: IAutoMovieMotionClockInstant[];

  /**
   * Where the hands are held, for a dance whose hands join another's or rest on
   * them; the joints' arms when absent.
   *
   * @param t Action seconds.
   * @returns Each placed hand's target.
   */
  hands?(t: number): IAutoMovieMotionHumanDanceTrajectory.IHands;

  /** The hands' contacts with partners, shares of the duration. */
  holds?: IAutoMovieMotionHumanDanceTrajectory.IHold[];
}
/** The hand holds of a dance trajectory. */
export namespace IAutoMovieMotionHumanDanceTrajectory {
  /** The placed hands; a hand absent keeps the joints' arm. */
  export interface IHands {
    /** The left hand's target. */
    left?: IAutoMovieMotionHumanArmTarget.ITarget;

    /** The right hand's target. */
    right?: IAutoMovieMotionHumanArmTarget.ITarget;
  }

  /** One hand held on a partner over a span. */
  export interface IHold {
    /** Which hand. */
    side: AutoMovieHumanSide;

    /** The partner's scene id. */
    subject: string;

    /** The partner's bone the hand holds. */
    bone: AutoMovieHumanoidBone;

    /** Start share. */
    start: number;

    /** End share. */
    end: number;
  }
}
