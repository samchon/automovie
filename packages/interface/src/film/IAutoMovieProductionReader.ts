import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieCompilerResult,
} from "../compiler";
import type { IAutoMovieProductionFrameRate } from "../production";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmBlend } from "./IAutoMovieFilmBlend";
import type { IAutoMovieFilmFiller } from "./IAutoMovieFilmFiller";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";

/**
 * Immutable playback. Single and batch reads take production seconds in
 * [0, duration). Preserve request order and any individual refusals.
 */
export interface IAutoMovieProductionReader extends IAutoMovieCompilerReader<
  number,
  IAutoMovieCompilerResult<IAutoMovieProductionReader.IFrame, AutoMovieFilmFindingKind>
> {
  readonly sequenceId: string;
  readonly rate: IAutoMovieProductionFrameRate;
  readonly duration: number;
  /** Address an encoded frame by integer index without a seconds round trip. */
  frame(index: number): IAutoMovieCompilerResult<IAutoMovieProductionReader.IFrame, AutoMovieFilmFindingKind>;
  /**
   * Present an exact limit. Left selects the outgoing side, right the incoming
   * side. Only the left limit exists at duration. Neither emits an event,
   * appends an encoded frame nor creates a take.
   */
  present(
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieCompilerResult<IAutoMovieProductionReader.IFrame, AutoMovieFilmFindingKind>;
}

export namespace IAutoMovieProductionReader {
  export interface IFrame {
    readonly productionSecond: number;
    readonly picture: IAutoMovieFilmLayer | IAutoMovieFilmBlend | IAutoMovieFilmFiller;
  }
}
