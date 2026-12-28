import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { FINGERS } from "../whole-body/FINGERS";

/**
 * One blow of a fighter whose left foot is ahead, at a partner who stands ahead and faces back.
 *
 * All lengths are shares of the leg of the fighter: to the left, up and ahead. Whoever has the right
 * foot ahead does its mirror image.
 */
export interface IBlow {
  /** Whether the end of the side ahead strikes or that of the side behind. */
  readonly own: "lead" | "rear";

  /** What strikes. */
  readonly end: IBlow.End;

  /** Part of the partner that is met, on the side from which the blow comes. */
  readonly on: string;

  /**
   * Where a blow at nobody ends, counted from the hips as the fighter stood. The hips of a partner
   * whom it meets are 0.2 farther ahead.
   */
  readonly ends: IAutoMovieVector3;

  /** Where the end turns, counted from the place it meets. */
  readonly back: IAutoMovieVector3;

  /** The way it comes, of any length. */
  readonly along: IAutoMovieVector3;

  /** When the blow lands, counted from the turning point. */
  readonly drives: AutoMovieMotionWhen;

  /** Degrees by which the chest is turned to the left at the turning point and at the contact. Absent, the hand stays in the guard and another end strikes. */
  readonly chest?: readonly [winds: number, drives: number];

  /** Degrees by which the elbow is bent at the contact. */
  readonly elbow?: number;

  /** Shape of both hands. A fist when absent. */
  readonly shape?: keyof typeof FINGERS;

  /** Whether the foot of that side leaves the ground, and whether the feet change their places in a hop before. */
  readonly kicks?: boolean;
  readonly switches?: boolean;

  /**
   * Degrees by which the hips are turned to the left at the turning point and at the contact. More
   * than half a turn keeps its sense and goes all the way round.
   */
  readonly faces: readonly [winds: number, drives: number];

  /** Degrees by which the hips face to the left as a kicking foot is drawn back. Half of those at the contact when absent. */
  readonly draws?: number;

  /** By how much the hips go ahead with the blow, and sink before it. */
  readonly push?: number;
  readonly sinks?: number;
}
export namespace IBlow {
  /** What strikes: a part of a fist, a palm, the forehead, or a site of an arm or a leg. */
  export type End = "Knuckles" | "FistBottom" | "Palm" | "HandBack" | "Elbow" | "forehead" | "Knee" | "Shin" | "Heel" | "Sole" | "ToePads";
}
