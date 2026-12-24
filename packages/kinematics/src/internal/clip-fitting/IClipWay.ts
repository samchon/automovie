import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where one end of the rig goes, seen from the link at which it begins. */
export interface IClipWay {
  /** Id of the end. */
  readonly end: string;

  /** Id of its site. */
  readonly site: string;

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
