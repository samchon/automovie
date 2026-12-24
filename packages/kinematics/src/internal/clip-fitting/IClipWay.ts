import type {
  IAutoMovieFrameReference,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Where one end of the rig goes, seen from the link at which it begins. */
export interface IClipWay {
  /** Id of the end. */
  readonly end: string;

  /** What goes this way: its site, or the place in a link at which a site on loose matter rests. */
  readonly frame: IAutoMovieFrameReference;

  /** Id of the link in whose axes the places are stated. */
  readonly from: string;

  /** The keys. */
  readonly keys: readonly IClipWay.IKey[];
}
export namespace IClipWay {
  /** The end at one second. */
  export interface IKey {
    /** Second of the recording. */
    readonly time: number;

    /** Its place, metres. */
    readonly place: IAutoMovieVector3;

    /** Its velocity, metres for each second of the recording. */
    readonly velocity: IAutoMovieVector3;
  }
}
