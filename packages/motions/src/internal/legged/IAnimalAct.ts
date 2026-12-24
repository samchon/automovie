import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { leaning } from "../statement/leaning";

/** What a body on feet does: beats of its trunk, and when and where each foot stands. Lengths are shares of its size. */
export interface IAnimalAct {
  /** Share ahead of the trunk's frame about which the trunk is stated and turns, negative toward the hind feet. 0 when absent. */
  readonly over?: number;

  /** The beats in order, at least one. */
  readonly beats: readonly IAnimalAct.IBeat[];

  /** When and where each foot stands. One that is not named stays where it was, and one with an empty list never stands. */
  readonly stands?: Readonly<Record<string, readonly IAnimalAct.IStand[]>>;

  /** Further sites that rest on something, such as a chest on the ground. */
  readonly rests?: readonly IAnimalAct.IRest[];
}
export namespace IAnimalAct {
  /** One moment. */
  export interface IBeat {
    readonly name: string;

    /** Seconds since the beat before. */
    readonly arrives: number;

    /** Where the trunk is then, counted from the begin. Two equal ones hold it between them. */
    readonly trunk?: ITrunk;

    /** Places of feet in the air, counted from where each one stood at the begin. */
    readonly raised?: Readonly<Record<string, IPlace>>;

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

  /** A place, and its degrees. */
  export interface ITrunk extends IPlace, leaning.IAngles {}

  /** A foot that stands between two beats. */
  export interface IStand {
    readonly from?: string;
    readonly to?: string | null;

    /** Counted from where it stood at the begin. */
    readonly at?: IPlace;

    /** Beat at which it sets out for that place. */
    readonly sets?: string;

    /** Whether it slides over the ground with the trunk. */
    readonly slides?: boolean;
  }

  /** A site that bears between two beats. */
  export interface IRest {
    readonly site: string;

    /** What bears it. What the feet stand on when absent. */
    readonly on?: IAutoMovieFrameReference;
    readonly from: string;
    readonly to?: string | null;
    readonly sets?: string;
  }
}
