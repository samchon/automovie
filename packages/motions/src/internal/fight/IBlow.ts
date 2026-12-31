import type { IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { FINGERS } from "../whole-body/FINGERS";

/**
 * One blow of a fighter whose left foot is ahead, at a partner who stands ahead and faces back.
 *
 * All lengths are shares of the leg of the fighter: to the left, up and ahead. Whoever has the right
 * foot ahead does its mirror image. A table states plain numbers, and an act also takes drawn or
 * tabled ones.
 */
export interface IBlow<Quantity extends IAutoMovieStagingNumber = number> {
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
  readonly ends: IBlow.IPlace<Quantity>;

  /** Where the end turns, counted from the place it meets. */
  readonly back: IBlow.IPlace<Quantity>;

  /** The way it comes, of any length. */
  readonly along: IAutoMovieVector3;

  /** When the blow lands, counted from the turning point. */
  readonly drives: AutoMovieMotionWhen;

  /** Degrees by which the chest is turned to the left at the turning point and at the contact. Absent, the hand stays in the guard and another end strikes. */
  readonly chest?: readonly [winds: Quantity, drives: Quantity];

  /** Degrees by which the elbow is bent at the contact. */
  readonly elbow?: Quantity;

  /** Shape of both hands. */
  readonly shape: keyof typeof FINGERS;

  /** How the hips go with a foot of that side that leaves the ground. `null`, both feet stay on it. */
  readonly kicks: IBlow.IKick<Quantity> | null;

  /** Whether the feet change their places in a hop before. */
  readonly switches?: boolean;

  /**
   * Degrees by which the hips are turned to the left at the turning point and at the contact. More
   * than half a turn keeps its sense and goes all the way round.
   */
  readonly faces: readonly [winds: Quantity, drives: Quantity];

  /** By how much the hips go ahead with the blow, and sink before it. */
  readonly push: Quantity;
  readonly sinks: Quantity;
}
export namespace IBlow {
  /** What strikes: a part of a fist, a palm, the forehead, or a site of an arm or a leg. */
  export type End = "Knuckles" | "FistBottom" | "Palm" | "HandBack" | "Elbow" | "forehead" | "Knee" | "Shin" | "Heel" | "Sole" | "ToePads";

  /** Shares of the leg to the left, up and ahead. */
  export interface IPlace<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x: Quantity;
    readonly y: Quantity;
    readonly z: Quantity;
  }

  /** Degrees by which the hips face to the left as the foot has left the ground and as it is drawn back. */
  export interface IKick<Quantity extends IAutoMovieStagingNumber = number> {
    readonly bears: Quantity;
    readonly draws: Quantity;
  }
}
