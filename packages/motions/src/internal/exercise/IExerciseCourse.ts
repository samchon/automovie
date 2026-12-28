import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { grip } from "../handling/grip";
import type { IArm } from "../whole-body/IArm";
import type { IFingers } from "../whole-body/IFingers";
import type { floorWays } from "../whole-body/floorWays";

/** An exercise as data: the way into its repetitions, one of them for each side that works, and the way out. */
export interface IExerciseCourse {
  /** The way into the repetitions, or all of it where nothing repeats. `SET_END` names the end of the last repetition. */
  readonly goes: IExerciseCourse.IWay;

  /** What bears the body from the way in to the end of the staging, except while a repetition lifts it. Absent, `goes` says all. */
  readonly rests?: readonly IExerciseCourse.IRest[];

  /** The repetitions. Absent, there is none. */
  readonly set?: IExerciseCourse.ISet;

  /** The way out, whose `begin` is the end of the last repetition. Absent, the body stays as that leaves it. */
  readonly closes?: IExerciseCourse.IWay;
}
export namespace IExerciseCourse {
  /** Positions that the body goes through once. */
  export interface IWay {
    /** The positions in order. */
    readonly positions: readonly IPosition[];

    /** What touches between which of them. One that ends where it begins is none and is left out. Absent, `rests` says all. */
    readonly contacts?: readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** Between which of them the weight stays over what bears it. */
    readonly balanced?: readonly AutoMovieMotionPassage.ICourse.ISpan[];
  }

  /** Repetitions that come again and again. */
  export interface ISet {
    /** How often `turns` come. */
    readonly count: number;

    /** What comes in each pass, in order: one repetition, or several whose sides differ. */
    readonly turns: readonly IRepetition[];
  }

  /** One repetition. The names in it are those of its own positions, `begin` and `end`. */
  export interface IRepetition {
    /**
     * The positions in order. The body comes to rest at the last one.
     *
     * @minItems 1
     */
    readonly positions: readonly IRepeated[];

    /** What of `rests` does not bear meanwhile, in the order of time. Absent, all of it bears. */
    readonly lifts?: readonly ILift[];

    /** What else touches between which positions, up to the end of the repetition where `to` is `null`. */
    readonly contacts?: readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** Between which positions the weight stays over what bears it, likewise. */
    readonly balanced?: readonly AutoMovieMotionPassage.ICourse.ISpan[];
  }

  /** One position of a repetition. Its name is that in the repetition. */
  export interface IRepeated extends Omit<IPosition, "sets"> {
    /** Its name as a moment of the exercise in repetition `n`, counted from 1. The name and that number when absent. */
    readonly as?: (n: number) => string;
  }

  /** Something that bears the body for good. */
  export interface IRest {
    /** Its name among them, such as `leftHeel`. */
    readonly part: string;

    /** Position of the way in, or `begin`, at which it first does, and from which it sets out. */
    readonly since: AutoMovieMotionPassage.ICourse.IMoment;
    readonly sets: string | null;

    /** Beat of the first turn that places the contact horizontally. Absent, the way down places it. */
    readonly lay?: string;

    /** Its contact over a time. It lies where it came down at `lay`, or where it lay first when that is absent. */
    readonly on: (
      span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">,
      lay?: IAutoMovieInstantReference,
    ) => AutoMovieMotionPassage.ICourse.IContact;
  }

  /** A time in which something of `rests` is off. */
  export interface ILift {
    readonly part: string;

    /** Positions of the repetition at which it goes and at which it is back. */
    readonly leaves: string;
    readonly comes: string;

    /** Position at which it sets out to come back, as a heel does over toes that stay. Absent, it passes on from where it was led last. */
    readonly sets?: string;
  }

  /** How the body is at a moment. */
  export interface IPosition extends Omit<floorWays.IPosition, "hands"> {
    /** Hands that go elsewhere than `arms` says. */
    readonly hands?: Readonly<Partial<Record<AutoMovieBodySide, IHand>>>;

    /** Sites of the body that come to a frame, such as a palm to the back. */
    readonly meets?: readonly (readonly [end: string, target: IAutoMovieFrameReference, hold: IAutoMovieDirections])[];
  }

  /** The body of a position, whatever its name and its time. */
  export type IPose = Omit<IPosition, "name" | "arrives" | "sets">;

  /** One hand. */
  export interface IHand {
    /** Where it is. Absent, `arm`, what it touches or a further end decides it. */
    readonly at?: Omit<grip.IPlace, "body" | "side">;

    /** The joints of its arm, which the place leaves unread. */
    readonly arm?: IArm;

    /** Its fingers. Absent, this position says nothing of them. */
    readonly fingers?: IFingers;
  }
}
