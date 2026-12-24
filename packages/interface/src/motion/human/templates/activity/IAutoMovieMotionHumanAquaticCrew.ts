import type { IAutoMovieMotionHumanPartGripOn } from "../../../command/IAutoMovieMotionHumanPartGripOn";
import type { IAutoMovieMotionHumanPartRide } from "../../../command/IAutoMovieMotionHumanPartRide";
import type { IAutoMovieMotionHumanPartTrunkLean } from "../../../command/IAutoMovieMotionHumanPartTrunkLean";

/**
 * Two rowers' contacts on a double scull.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanAquaticCrew {
  /** The hull, its two stations and the rowed interval. */
  export interface IProps<Instant extends string = string> {
    /** The oared hull's subject. Its drive moves the seats and the oars. */
    readonly hull: string;

    /** Both rowers' sites on the hull. */
    readonly crew: IStations<IStation>;

    /** The catch. Both rowers are on their seats with the handles in their hands. */
    readonly start: Instant;

    /** The blades leave the water, which ends the drive. */
    readonly extraction: Instant;

    /** The following catch. */
    readonly end: Instant;
  }

  /** The bow and stroke stations of the shell. */
  export interface IStations<Station> {
    /** Forward rower. */
    readonly bow: Station;

    /** Aft rower. */
    readonly stroke: Station;
  }

  /** One rower's named sites on the hull. */
  export interface IStation {
    /** The performer occupying the station. */
    readonly performer: string;

    /** The seat, with its +Z facing the rower. */
    readonly seat: string;

    /** The stretcher under the rower's left foot. */
    readonly leftFoot: string;

    /** The stretcher under the rower's right foot. */
    readonly rightFoot: string;

    /** The left handle, whose +X lies along the grip. */
    readonly leftGrip: string;

    /** The right handle, whose +X lies along the grip. */
    readonly rightGrip: string;
  }

  /** The operations that keep one rower on the moving hull. */
  export interface IRower<Instant extends string = string> {
    /** The performer occupying the station. */
    readonly performer: string;

    /** The seat and both stretchers carry the body. */
    readonly base: IAutoMovieMotionHumanPartRide<Instant>;

    /** The trunk, forward at each catch and laid back at the extraction. */
    readonly trunk: readonly IAutoMovieMotionHumanPartTrunkLean<Instant>[];

    /** The hands on the left and right handles. */
    readonly grips: readonly [
      left: IAutoMovieMotionHumanPartGripOn<Instant>,
      right: IAutoMovieMotionHumanPartGripOn<Instant>,
    ];
  }

  /** An instant the hull's drive publishes, which both rowers share. */
  export interface ICue {
    /** The cue's name. */
    readonly label: string;

    /** The hull's subject. */
    readonly of: string;

    /** The event of the hull's drive. */
    readonly event: string;

    /** Zero-based occurrence of the event. */
    readonly index: number;
  }
}
