import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
} from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieProductionFrameRate } from "../production";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmBlend } from "./IAutoMovieFilmBlend";
import type { IAutoMovieFilmFiller } from "./IAutoMovieFilmFiller";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";

/**
 * Immutable playback.
 *
 * Single and batch reads take production seconds in
 * [0, duration). Preserve request order and any individual refusals.
 */
export interface IAutoMovieProductionReader extends IAutoMovieCompilerReader<
  number,
  IAutoMovieResult<IAutoMovieProductionReader.IFrame, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>
> {
  /** The retained edit remains distinct from a lookup by its sequence id. */
  readonly type: "production";
  readonly sequenceId: string;
  readonly rate: IAutoMovieProductionFrameRate;
  readonly duration: number;
  /** Address an encoded frame by integer index without a seconds round trip. */
  frame(index: number): IAutoMovieResult<IAutoMovieProductionReader.IFrame, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Present an exact limit.
   *
   * Left selects the outgoing side, right the incoming
   * side. Only the left limit exists at duration. Neither emits an event,
   * appends an encoded frame nor creates a take.
   */
  present(
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieResult<IAutoMovieProductionReader.IFrame, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
}

export namespace IAutoMovieProductionReader {
  export interface IFrame {
    readonly productionSecond: number;
    readonly picture: IAutoMovieFilmLayer | IAutoMovieFilmBlend | IAutoMovieFilmFiller;
  }
}
