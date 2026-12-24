import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanClearanceEntity } from "./IAutoMovieMotionHumanClearanceEntity";
import type { IAutoMovieMotionHumanClearanceObstacles } from "./IAutoMovieMotionHumanClearanceObstacles";
import type { IAutoMovieMotionHumanClearanceOwn } from "./IAutoMovieMotionHumanClearanceOwn";
import type { IAutoMovieMotionHumanClearancePerformer } from "./IAutoMovieMotionHumanClearancePerformer";

/**
 * What body parts must not pass through, and how far they are from it.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export namespace IAutoMovieMotionHumanClearance {
  /** What a part must clear: its own body, any entity, another performer, or the scene's obstacles. */
  export type ISubject =
    | IAutoMovieMotionHumanClearanceOwn
    | IAutoMovieMotionHumanClearanceEntity
    | IAutoMovieMotionHumanClearancePerformer
    | IAutoMovieMotionHumanClearanceObstacles;

  /** Distances to measure on a posture. */
  export interface IQuery {
    /** The parts measured, each against its own collider. */
    parts: readonly AutoMovieHumanoidBone[];
    /** What they are measured against. */
    subjects: readonly ISubject[];
    /** The posture. */
    posture: IAutoMovieMotionHumanPosture;
    /** The second, since the action's start, at which moving subjects are read. */
    time: number;
  }

  /** One part's signed distance to one subject. */
  export interface IDistance {
    /** The part. */
    part: AutoMovieHumanoidBone;
    /** The subject, as given. */
    subject: ISubject;
    /** The signed distance, metres; negative inside. */
    distance: number;
  }

  /** A point of the step's vertical plane. */
  export interface IPoint {
    /** Distance along the step, metres. */
    z: number;

    /** Height, metres. */
    y: number;
  }
}
