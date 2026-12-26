import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieNumberSum } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { grip } from "../handling/grip";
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

  /** Periodic lowering for uniform repetitions, used when no per-position timing override is stated. */
  readonly repeat?: IExerciseCourse.IRepeat;
}
export namespace IExerciseCourse {
  /** Uniform repetitions lowered to one `AutoMovieMotionPassage.repeat` cycle between an intro and an outro. */
  export interface IRepeat {
    readonly before: readonly IPosition[];
    readonly beforeContacts: readonly AutoMovieMotionPassage.ICourse.IContact[];
    readonly balanced: readonly AutoMovieMotionPassage.ICourse.ISpan[];
    readonly period: IAutoMovieNumberSum;
    readonly count: number;
    readonly pass: readonly IPassPosition[];
    readonly passContacts: readonly AutoMovieMotionReach.IRepeat.ITouch[];
    readonly after: readonly IPosition[];
    readonly afterContacts: readonly AutoMovieMotionPassage.ICourse.IContact[];
  }

  /** One position inside a repeating pass, at a share in `(0, 1]` of it, or in `(0, of]`. */
  export interface IPassPosition extends IPose, Pick<AutoMovieMotionPassage.IRepeat.IPosition, "share" | "of"> {
    readonly name: string;
    readonly at: (n: number) => string;
  }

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
    readonly at?: Omit<grip.IPlace, "body" | "side">;

    /** The joints of its arm, which the place leaves unread. */
    readonly arm?: IArm;

    /** Its fingers, which stay so until another position changes them. */
    readonly fingers?: IFingers;
  }
}
