import type {
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/** A body borne on one or two others, with the film seconds that all of them share. */
export interface ICouple {
  readonly borne: string;
  /** The action of the borne body, null where none is staged and the bearers wait. */
  readonly row: Reader.IAction | null;
  readonly bearers: readonly ICouple.IBearer[];
  /** Kilograms that the borne person carries besides the body. */
  readonly extra: number;
  readonly down: Bearing.ICoupleDown;
  /** The hands leave and the body is lifted. */
  readonly from: number;
  /** The body rests on its bearers. */
  readonly start: number;
  readonly end: number;
  /** The hands are back and the body is down. */
  readonly to: number;
}

/** Companion types of {@link ICouple}. */
export namespace ICouple {
  export interface IBearer {
    readonly role: "bearer" | "second";
    readonly performer: string;
    readonly row: Reader.IAction;
    readonly key: Bearing.ICoupleKey;
  }
}
