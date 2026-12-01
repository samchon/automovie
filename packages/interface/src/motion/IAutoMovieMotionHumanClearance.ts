import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * Clearance between body parts and what they must not pass through
 * (`AutoMovieMotionHumanClearance`): signed distances on a posture, a margin
 * kept over a window, and the path of a swinging foot over a profile it must
 * clear.
 *
 * The swinging foot's path is the shortest one from where it leaves to where
 * it lands that stays on or above a required height everywhere between, with
 * its corners rounded. A foot stepping onto a stair, over a threshold or across
 * an obstacle moves in the vertical plane of its step. What it must clear is a
 * height required of its ankle at each place along the step (the surface under
 * each point of its sole there, plus the clearance near an edge). The shortest
 * path above such a profile is the taut string over it: the upper convex hull
 * of the profile between the two ends, which rises steeply beside a riser,
 * runs along the line of the nosings and drops once the sole is past the last
 * edge, as the foot's path on stairs does. The hull's corners are rounded
 * within `RADIUS` so the foot's direction turns smoothly, which lowers the path
 * by at most half the radius at a corner; the caller's clearance carries that.
 */
export namespace IAutoMovieMotionHumanClearance {
  /** What a part must clear: its own body, any entity, another performer, or the scene's obstacles. */
  export type Subject = IOwn | IEntity | IPerformer | IObstacles;

  /** Bones of the performer's own body. */
  export interface IOwn {
    type: "own";
    /** The bones. */
    bones: readonly AutoMovieHumanoidBone[];
  }

  /** Any placed entity's colliders: a prop, a vehicle, an animal, a tree. */
  export interface IEntity {
    type: "entity";
    /** The entity. */
    entity: string;
  }

  /** Another performer's colliders. */
  export interface IPerformer {
    type: "performer";
    /** The performer. */
    subject: string;
  }

  /** The scene's obstacles. */
  export interface IObstacles {
    type: "obstacles";
  }

  /** Distances to measure on a posture. */
  export interface IQuery {
    /** The parts measured, each against its own collider. */
    parts: readonly AutoMovieHumanoidBone[];
    /** What they are measured against. */
    subjects: readonly Subject[];
    /** The posture. */
    posture: IAutoMovieMotionHumanPosture;
    /** The second, since the action's start, at which moving subjects are read. */
    seconds: number;
  }

  /** One part's signed distance to one subject. */
  export interface IDistance {
    /** The part. */
    part: AutoMovieHumanoidBone;
    /** The subject, as given. */
    subject: Subject;
    /** The signed distance, metres; negative inside. */
    distance: number;
  }

  /**
   * Parts kept at least a margin from subjects over a window.
   *
   * @template Instant The instants the phases name.
   */
  export interface IKeep<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /**
     * The parts kept clear, none of them an arm's bone; only their free joints
     * move (the spine's chain for the trunk, the neck and the head, the hip's
     * for a leg). An arm and its held prop keep clear through
     * `IAutoMovieMotionHumanReach.IArm.keep`.
     */
    parts: readonly AutoMovieHumanoidBone[];
    /** What they are kept clear of. */
    subjects: readonly Subject[];
    /**
     * The minimum distance, metres: a number fixes it, and a measured range
     * sets it at the performer's proficiency before seed scatter. The seed
     * may request extra distance where the free joints permit it. Omit for
     * `clearance.margin`, or `clearance.partner` against another performer.
     */
    margin?: number | IAutoMovieMotionHumanVariation.IRange;
    /** The instant the margin is first kept. */
    from: Instant;
    /** The instant it is last kept. */
    to: Instant;
  }

  /**
   * Hanging arms let out clear of the thighs over a window
   * (`AutoMovieMotionHumanClearance.arms`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IArms<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /**
     * The arms that hang, written by joint angles with no hand goal; both
     * when absent. Leave out an arm the act lays on something.
     */
    sides?: readonly AutoMovieHumanSide[];
    /** The instant the arms are first kept clear. */
    from: Instant;
    /** The instant they are last kept clear. */
    to: Instant;
  }

  /** A point of the step's vertical plane. */
  export interface IPoint {
    /** Distance along the step, metres. */
    z: number;

    /** Height, metres. */
    y: number;
  }
}
