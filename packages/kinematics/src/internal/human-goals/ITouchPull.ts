import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** What a touch asks of the trunk of one body, in film seconds. */
export interface ITouchPull {
  readonly performer: string;
  /** The way to the touch begins. */
  readonly begin: number;
  readonly arrival: number;
  readonly departure: number;
  /** The way back is over. */
  readonly end: number;
  /** What the body as its act alone shows it is asked for, null where a body has no pose. */
  read(instant: Reader.IInstant): ITouchPull.IDemand | null;
}

/** Companion types of {@link ITouchPull}. */
export namespace ITouchPull {
  /** A point that the trunk carries, and how near to a place it must come. */
  export interface IDemand {
    readonly from: Vector;
    readonly to: Vector;
    /** Metres, zero for a point that comes to lie on the place. */
    readonly within: number;
  }
}
