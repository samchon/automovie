import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** What one relation of a motion bears at one second. */
export type IAutoMovieStagedLoad =
  | IAutoMovieStagedLoad.ILoaded
  | IAutoMovieStagedLoad.IUnknown;
export namespace IAutoMovieStagedLoad {
  /** Its force is known. All of it is in the axes of the staging. */
  export interface ILoaded {
    /** The variant. */
    readonly type: "loaded";

    /** The force on the second frame of the relation, newtons. */
    readonly force: IAutoMovieVector3;

    /** Where it acts, metres. */
    readonly point: IAutoMovieVector3;

    /** The moment about that point, newton metres. */
    readonly moment: IAutoMovieVector3;
  }

  /** Nobody can tell its force. */
  export interface IUnknown {
    /** The variant. */
    readonly type: "unknown";

    /** What is missing for it. */
    readonly missing: string;
  }
}
