import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { leaning } from "../statement/leaning";

/** What a body on feet does: beats of its trunk, and when and where each foot stands. Lengths are shares of its size. */
export interface IAnimalAct {
  /** Sites between which the trunk turns and is stated, such as both hind or both fore feet. The trunk itself when absent. */
  readonly over?: readonly [string, ...string[]];

  /** The beats in order, at least one. */
  readonly beats: readonly IAnimalAct.IBeat[];

  /** When and where each foot stands by its site. One with an empty list never stands. */
  readonly stands?: Readonly<Record<string, readonly IAnimalAct.IStand[]>>;

  /** When and where every foot stands that `stands` does not name. None of them stands with an empty list. */
  readonly others: readonly IAnimalAct.IStand[];

  /** Further sites that rest on something, such as a chest on the ground. */
  readonly rests?: readonly IAnimalAct.IRest[];

  /** Joints that swing to and fro from the begin to the last beat, over whatever else moves them. */
  readonly swings?: IAnimalAct.ISwings;

  /** Whether any trunk beat leaves an axis open (`null`), so trunk beats are declared as goals instead of a path. */
  readonly openTrunk?: true;
}
export namespace IAnimalAct {
  /** One moment. */
  export interface IBeat {
    readonly name: string;

    /** Seconds since the beat before. */
    readonly arrives: IAutoMovieStagingNumber;

    /** Where the trunk is then, counted from the begin. Two equal ones hold it between them. */
    readonly trunk?: ITrunk;

    /** Places of feet in the air, counted from where each one stood at the begin. */
    readonly raised?: Readonly<Record<string, IPlace>>;

    /** Places of feet in the air, counted from where each one would ride with the trunk. */
    readonly tucked?: Readonly<Record<string, IPlace>>;

    /** Beat at which the raised feet set out. They pass on when absent. */
    readonly sets?: string;

    /** Degrees of joints, by `joint` or `joint.axis`. */
    readonly bends?: Readonly<Record<string, number>>;
  }

  /** Shares to the left, up and ahead. */
  export interface IPlace {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
  }

  /** A place, and its degrees. `null` on an axis leaves it open for contacts and joints to decide. */
  export interface ITrunk extends leaning.IAngles {
    readonly x?: number | null;
    readonly y?: number | null;
    readonly z?: number | null;
  }

  /** A rhythm of joints. */
  export interface ISwings {
    /** Degrees to each side by `joint` or `joint.axis`, first the way of the sign. */
    readonly joints: Readonly<Record<string, number>>;

    /** Seconds of one swing to both sides. */
    readonly period: IAutoMovieStagingNumber;

    /** Seconds in which it grows from rest and dies away. */
    readonly ramp: IAutoMovieStagingNumber;
  }

  /** A foot that stands between two beats. */
  export interface IStand {
    /** Beat from which it stands, or `begin`. */
    readonly from: string;

    /** Beat at which it leaves. `null`, it stands to the end of the act. */
    readonly to: string | null;

    /** Counted from where it stood at the begin. */
    readonly at?: IPlace;

    /** Degrees to the left about the act's `over` pivot, carrying the foothold round it. 0 when absent. */
    readonly turn?: number;

    /** Beat at which it sets out for that place. */
    readonly sets?: string;

    /** Whether it slides over the ground with the trunk. */
    readonly slides?: boolean;
  }

  /** A site that bears between two beats. */
  export interface IRest {
    readonly site: string;

    /** What bears it. `null`, what the feet stand on. */
    readonly on: IAutoMovieFrameReference | null;
    readonly from: string;

    /** Beat at which it leaves. `null`, it rests to the end of the act. */
    readonly to: string | null;
    readonly sets?: string;
  }
}
