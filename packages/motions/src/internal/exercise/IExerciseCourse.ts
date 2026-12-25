import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionGrip } from "../../templates/interaction/handling/AutoMovieMotionGrip";
import type { IArm } from "../whole-body/IArm";
import type { IFingers } from "../whole-body/IFingers";
import type { floorWays } from "../whole-body/floorWays";

/** An exercise as data: the positions of the body, what touches between them and where the weight is kept. */
export interface IExerciseCourse {
  /**
   * The positions in order.
   *
   * @minItems 1
   */
  readonly positions: readonly IExerciseCourse.IPosition[];

  /** What touches between which positions. One that ends where it begins is none and is left out. */
  readonly contacts: readonly AutoMovieMotionPassage.ICourse.IContact[];

  /** Between which positions the weight stays over what bears it. */
  readonly balanced: readonly AutoMovieMotionPassage.ICourse.ISpan[];
}
export namespace IExerciseCourse {
  /** How the body is at a moment. */
  export interface IPosition extends Omit<floorWays.IPosition, "hands"> {
    /** Hands that go elsewhere than `arms` says. */
    readonly hands?: Readonly<Partial<Record<AutoMovieBodySide, IHand>>>;

    /** Sites of the body that come to a frame, such as a palm to the back. */
    readonly meets?: readonly (readonly [end: string, target: IAutoMovieFrameReference, hold: IAutoMovieDirections])[];
  }

  /** The body of a position, whatever its name and its time. */
  export type IPose = Omit<IPosition, "name" | "arrives">;

  /** One hand. */
  export interface IHand {
    /** Where it is. Absent, `arm`, what it touches or a further end decides it. */
    readonly at?: Omit<AutoMovieMotionGrip.IPlace, "body" | "side">;

    /** The joints of its arm, which the place leaves unread. */
    readonly arm?: IArm;

    /** Its fingers, which stay so until another position changes them. */
    readonly fingers?: IFingers;
  }
}
