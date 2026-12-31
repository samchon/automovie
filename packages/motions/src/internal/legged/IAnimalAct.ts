import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { leaning } from "../statement/leaning";

/**
 * What a body on feet does: beats of its trunk, and when and where each foot stands. Lengths are
 * shares of its size.
 *
 * An axis of the trunk can be left open only in an act that says so by `openTrunk`.
 *
 * @template Quantity Plain numbers, or staging numbers that are drawn or read from a table.
 */
export type IAnimalAct<Quantity extends IAutoMovieStagingNumber = number> =
  | IAnimalAct.ILed<Quantity>
  | IAnimalAct.IOpen<Quantity>;
export namespace IAnimalAct {
  /** What an act states whatever its trunk does. */
  export interface IBase<Quantity extends IAutoMovieStagingNumber = number> {
    /** Sites between which the trunk turns and is stated, such as both hind or both fore feet. The trunk itself when absent. */
    readonly over?: readonly [string, ...string[]];

    /** When and where each foot stands by its site. One with an empty list never stands. */
    readonly stands?: Readonly<Record<string, readonly IStand<Quantity>[]>>;

    /** When and where every foot stands that `stands` does not name. None of them stands with an empty list. */
    readonly others: readonly IStand<Quantity>[];

    /** Further sites that rest on something, such as a chest on the ground. */
    readonly rests?: readonly IRest[];

    /** Joints that swing to and fro from the begin to the last beat, over whatever else moves them. */
    readonly swings?: ISwings<Quantity>;
  }

  /** An act whose trunk follows one path through all of its beats. */
  export interface ILed<Quantity extends IAutoMovieStagingNumber = number> extends IBase<Quantity> {
    readonly openTrunk?: undefined;

    /**
     * The beats in order.
     *
     * @minItems 1
     */
    readonly beats: readonly [IBeat<Quantity>, ...IBeat<Quantity>[]];
  }

  /** An act whose trunk beats are goals, so that contacts and joints decide an axis which a beat leaves open. */
  export interface IOpen<Quantity extends IAutoMovieStagingNumber = number> extends IBase<Quantity> {
    readonly openTrunk: true;

    /**
     * The beats in order.
     *
     * @minItems 1
     */
    readonly beats: readonly [
      IBeat<Quantity, IOpenTrunk<Quantity>>,
      ...IBeat<Quantity, IOpenTrunk<Quantity>>[],
    ];
  }

  /** One moment. */
  export interface IBeat<
    Quantity extends IAutoMovieStagingNumber = number,
    Trunk extends IOpenTrunk<Quantity> = ITrunk<Quantity>,
  > {
    readonly name: string;

    /** Seconds since the beat before. */
    readonly arrives: IAutoMovieStagingNumber;

    /** Where the trunk is then, counted from the begin. Two equal ones hold it between them. */
    readonly trunk?: Trunk;

    /** Places of feet in the air, counted from where each one stood at the begin. */
    readonly raised?: Readonly<Record<string, IPlace<Quantity>>>;

    /** Places of feet in the air, counted from where each one would ride with the trunk. */
    readonly tucked?: Readonly<Record<string, IPlace<Quantity>>>;

    /** Beat at which the raised feet set out. They pass on when absent. */
    readonly sets?: string;

    /** Degrees of joints, by `joint` or `joint.axis`. */
    readonly bends?: Readonly<Record<string, Quantity>>;
  }

  /** Shares to the left, up and ahead. */
  export interface IPlace<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x?: Quantity;
    readonly y?: Quantity;
    readonly z?: Quantity;
  }

  /** A place, and its degrees. */
  export interface ITrunk<Quantity extends IAutoMovieStagingNumber = number>
    extends IPlace<Quantity>, leaning.IAngles<Quantity> {}

  /** A place, and its degrees. `null` on an axis leaves it open for contacts and joints to decide. */
  export interface IOpenTrunk<Quantity extends IAutoMovieStagingNumber = number>
    extends leaning.IAngles<Quantity> {
    readonly x?: Quantity | null;
    readonly y?: Quantity | null;
    readonly z?: Quantity | null;
  }

  /** A rhythm of joints. */
  export interface ISwings<Quantity extends IAutoMovieStagingNumber = number> {
    /** Degrees to each side by `joint` or `joint.axis`, first the way of the sign. */
    readonly joints: Readonly<Record<string, Quantity>>;

    /** Seconds of one swing to both sides. */
    readonly period: IAutoMovieStagingNumber;

    /** Seconds in which it grows from rest and dies away. */
    readonly ramp: IAutoMovieStagingNumber;
  }

  /** A foot that stands between two beats. */
  export interface IStand<Quantity extends IAutoMovieStagingNumber = number> {
    /** Beat from which it stands, or `begin`. */
    readonly from: string;

    /** Beat at which it leaves. `null`, it stands to the end of the act. */
    readonly to: string | null;

    /** Counted from where it stood at the begin. A drawn place of `others` is the same for all feet. */
    readonly at?: IPlace<Quantity>;

    /** Degrees to the left about the act's `over` pivot, carrying the foothold round it. 0 when absent. */
    readonly turn?: Quantity;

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
