import type { IAutoMovieClipFit, IAutoMovieStaging } from "@automovie/interface";

/** A recorded walk that was fitted to a rig with legs of other lengths. */
export interface IClippedWalk {
  /** The fit. */
  readonly fit: IAutoMovieClipFit;

  /** The rig on level ground with all statements of the fit. */
  readonly staging: IAutoMovieStaging;

  /** Where each leg stood in the recording, by the formula. */
  readonly stances: readonly IClippedWalk.IStance[];
}
export namespace IClippedWalk {
  /** One leg of the recording, one metre long, and of the rig. */
  export interface ILeg {
    /** Name. */
    readonly id: string;

    /** Metres of its first joint beside and before the middle of the recorded carrier. */
    readonly hip: { readonly x: number; readonly z: number };

    /** 1 when its middle joint points along +Z, -1 against it. */
    readonly ahead: 1 | -1;

    /** Part of the period by which it is later. */
    readonly phase: number;

    /** Length of the leg of the rig, metres. */
    readonly length: number;
  }

  /** One stance. */
  export interface IStance {
    /** Name of the leg. */
    readonly leg: string;

    /** Its begin, seconds. */
    readonly start: number;

    /** Its end, seconds. */
    readonly end: number;

    /** Where the foot stood on the ground of the recording, metres. */
    readonly place: { readonly x: number; readonly z: number };

    /** Where the first joint of the leg was along +Z in the middle of this time, metres. */
    readonly above: number;
  }
}
