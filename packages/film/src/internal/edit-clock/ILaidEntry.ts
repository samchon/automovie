import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieSequenceGap,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISourceRange } from "./ISourceRange";

/** An entry of an edit that has a length, before it has a place on the clock. */
export type ILaidEntry = ILaidEntry.IPlay | ILaidEntry.IGap;

export namespace ILaidEntry {
  export interface IPlay {
    readonly type: "play";
    /** Position among the declared entries. */
    readonly index: number;
    readonly input: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot>;
    readonly source: ISourceRange;
    /** Bounds of the central part on the shot clock. */
    readonly offset: IRatio;
    readonly limit: IRatio;
    /** Shot seconds in one second of the film. */
    readonly speed: IRatio;
    /** Seconds of the film that the central part takes. */
    readonly played: IRatio;
  }

  export interface IGap {
    readonly type: "gap";
    readonly index: number;
    readonly input: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceGap>;
    readonly frames: number;
  }
}
