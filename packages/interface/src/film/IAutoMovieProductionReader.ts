import type { IAutoMovieSequenceDisplay } from "../cinematics";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
} from "../compiler";
import type { IAutoMovieNodeChannel } from "../core/IAutoMovieNodeChannel";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type {
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
} from "../motion";
import type { IAutoMovieProductionFrameRate } from "../production";
import type { IAutoMovieStagedLoad } from "../staging/compiled/IAutoMovieStagedLoad";
import type { IAutoMovieStagingCompilation } from "../staging/report/IAutoMovieStagingCompilation";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmBlend } from "./IAutoMovieFilmBlend";
import type { IAutoMovieFilmFiller } from "./IAutoMovieFilmFiller";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";
import type { IAutoMovieFilmStack } from "./IAutoMovieFilmStack";
import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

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
  /** Retained position including gaps, with clips of layers after all entries, or undefined for an unknown id. */
  entryIndex(entryId: string): number | undefined;
  /**
   * Identify a play without copying the edit. A gap, absent index or
   * mismatch with the requested shot has no matching play.
   */
  playId(index: number, shotId?: string): string | undefined;
  readonly rate: IAutoMovieProductionFrameRate;
  readonly duration: number;
  /**
   * Every continuity requirement that the edit meets, with what was compared for it.
   *
   * One that fails or cannot be measured is absent here and is a finding of the edit,
   * which plays on.
   */
  readonly continuity: readonly IAutoMovieProductionReader.IContinuity[];
  /**
   * Select the retained performance of a particular play before trimming.
   *
   * Preserve its original film clock and scope across edits. Refuse gaps,
   * unbound plays and unknown entry ids without looking up another source.
   */
  performance(
    entryId: string,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Select the compiled staging of a particular play before trimming, on its own clock.
   *
   * Refuse gaps, unbound plays, unknown entry ids and a play whose scene names a
   * performance.
   */
  staging(
    entryId: string,
  ): IAutoMovieResult<IAutoMovieStagingCompilation, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Read what the relations of a play's staging bear at a second on the staging's own clock.
   *
   * There is one entry for each relation of its motion, in their order, and `null` for one
   * that does not hold then or bears nothing. The compiler finds them when they are asked, so
   * unlike all other reads this one needs its session. A closed or edited one is a `stale`
   * finding. Refuse the same entries as `staging`.
   */
  stagingLoads(
    entryId: string,
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieResult<readonly (IAutoMovieStagedLoad | null)[], IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Map a performance interval to this play's visible production seconds.
   *
   * Include transition handles, the source origin, trim and playback rate.
   * An empty intersection yields null. Refuse gaps and unknown plays.
   */
  project(
    entryId: string,
    interval: IAutoMovieMotionInterval,
  ): IAutoMovieResult<IAutoMovieProductionReader.IProjection | null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /** Address an encoded frame by integer index without a seconds round trip. */
  frame(
    index: number,
  ): IAutoMovieResult<IAutoMovieProductionReader.IFrame, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * The same picture and refusals as read, or present when given a side.
   * Publish only each shot's identity and clock, omitting scene buffers.
   */
  plan(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieResult<IAutoMovieProductionReader.IFrame<IAutoMovieProductionReader.IClock>, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /** Return the shot second or refusal of layer without copying the shot. */
  layerTime(
    entryId: string,
    productionSecond: number,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Map a shutter time of layer to the play's own clocks.
   *
   * The edit alone gives them, so a picture that layer refuses still has a clock.
   */
  layerClock(
    entryId: string,
    productionSecond: number,
  ): IAutoMovieResult<IAutoMovieProductionReader.ILayerClock, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Place the camera of layer without its picture.
   *
   * The performance is read only when the camera frames a performer. A refusal
   * of the focus or of an unread pose is left to layer.
   */
  layerCamera(
    entryId: string,
    productionSecond: number,
  ): IAutoMovieResult<Pick<IAutoMovieFilmView, "camera" | "projection">, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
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
  /** One channel compared across the hard cut into a play. */
  export interface IContinuity {
    /** The play after the cut. */
    readonly entryId: string;
    readonly node: string;
    readonly component: IAutoMovieNodeChannel["path"];
    /**
     * What the comparison covers. `root` is the place of the body as a whole:
     * its joints were not compared, so the pose may differ across the cut.
     * `links` are the places of its links in the world, and `values` its coordinates.
     */
    readonly compared: "root" | "links" | "values";
    /** The link or the coordinate that `change` belongs to. Absent for `root`. */
    readonly part?: string;
    /** Measured change, in metres for translation and radians for rotation. */
    readonly change: number;
    /** The declared inclusive maximum, in the unit of `change`. */
    readonly tolerance: number;
  }

  /** Visible portion of a single play in production seconds. */
  export interface IProjection {
    /** Included opening second. */
    readonly start: number;
    /** Closing second, excluded unless endInclusive is true. */
    readonly end: number;
    /**
     * Corresponding interval on the original performance clock.
     *
     * Preserve uncut endpoints exactly. A smaller end than the input end
     * means the play cut away the observation's closing witness.
     */
    readonly source: IAutoMovieMotionInterval;
    /** True only for the play owning the final left limit at production duration. */
    readonly endInclusive: boolean;
  }

  /** Retained source identity and shot-local time of a checked layer. */
  export type IClock = Pick<IAutoMovieFilmView, "shotId" | "shotSecond">;

  /** One shutter time on the clocks of its play. */
  export interface ILayerClock {
    /** Seconds on the shot's own clock. */
    readonly shotSecond: number;
    /** Seconds on the clock of the play's performance. */
    readonly filmSecond: number;
  }

  export interface IFrame<View = IAutoMovieFilmView> {
    readonly productionSecond: number;
    /** Entry owning this instant on the central edit, null in a gap. */
    readonly live: string | null;
    /** Entry or clip with the greatest weight among the plays, live on ties and null without a play. */
    readonly shown: string | null;
    readonly picture:
      | IAutoMovieFilmLayer<View>
      | IAutoMovieFilmBlend<View>
      | IAutoMovieFilmStack<View>
      | IAutoMovieFilmFiller;
  }
}
