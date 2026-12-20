import type { IAutoMovieSequenceDisplay } from "../cinematics";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
} from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMoviePerformanceReader } from "../motion";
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
  /** Retained occurrence order and active spans. Entry indices include gaps. */
  readonly layout: IAutoMovieSequenceDisplay;
  readonly rate: IAutoMovieProductionFrameRate;
  readonly duration: number;
  /**
   * Select the retained performance of a particular play before trimming.
   *
   * Preserve its original film clock and scope across edits. Refuse gaps,
   * unbound plays and unknown entry ids without looking up another source.
   */
  performance(
    entryId: string,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /** Address an encoded frame by integer index without a seconds round trip. */
  frame(index: number): IAutoMovieResult<IAutoMovieProductionReader.IFrame, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Sample the selected play for a shutter exposure, independently of the live cut.
   *
   * Hold the opening right limit before the active span and the closing left
   * limit at or after its end. Refuse gaps, unknown plays and nonfinite times.
   */
  layer(
    entryId: string,
    productionSecond: number,
  ): IAutoMovieResult<IAutoMovieFilmLayer, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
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
    /** Entry owning this instant on the central edit, null in a gap. */
    readonly live: string | null;
    /** Entry with the greatest picture weight, live on ties and null in a gap. */
    readonly shown: string | null;
    readonly picture: IAutoMovieFilmLayer | IAutoMovieFilmBlend | IAutoMovieFilmFiller;
  }
}
