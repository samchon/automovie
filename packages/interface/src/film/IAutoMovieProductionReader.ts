import type {
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceShot,
} from "../cinematics";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
} from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieMotionInterval } from "../motion";
import type {
  IAutoMovieAssetLedger,
  IAutoMovieProductionFrameRate,
} from "../production";
import type { IAutoMovieStagedLoad } from "../staging/compiled/IAutoMovieStagedLoad";
import type { IAutoMovieStagingCompilation } from "../staging/report/IAutoMovieStagingCompilation";
import type { IAutoMovieTextureClosureInput } from "../validation/IAutoMovieTextureClosureInput";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmBlend } from "./IAutoMovieFilmBlend";
import type { IAutoMovieFilmCutMeasure } from "./IAutoMovieFilmCutMeasure";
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
   * The production and asset records that the sequence declares. They state the
   * digest of each project file that the pictures name. Omitted when the sequence
   * declares none.
   */
  readonly ledger?: IAutoMovieAssetLedger;
  /** Every prepared image binding of a ledger-backed edit, before frame selection. */
  readonly textures?: IAutoMovieTextureClosureInput.IInventory;
  /**
   * Every continuity requirement that the edit meets, with what was compared for it.
   *
   * One that fails or cannot be measured is absent here and is a finding of the edit,
   * which plays on.
   */
  readonly continuity: readonly IAutoMovieProductionReader.IContinuity[];
  /** One measure for each hard cut between two plays of one scene, in the order of the edit. */
  readonly cuts: readonly IAutoMovieFilmCutMeasure[];
  /**
   * Select the compiled staging of a particular play before trimming, on its own clock.
   *
   * Refuse gaps, unbound plays and unknown entry ids.
   */
  staging(
    entryId: string,
  ): IAutoMovieResult<IAutoMovieStagingCompilation, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Read what the relations of a play's staging bear at a second on the staging's own clock.
   *
   * There is one entry for each relation of its motion, in their order, and `null` for one
   * that does not hold then or bears nothing. The compiler prepares them when a play is first
   * asked, so unlike all other reads the first one needs its session. When that is closed or
   * edited by then, this and every later read is a `stale` finding. Once prepared, they answer
   * for the motion that this reader shows, also after an edit or the end of the session.
   * Refuse the same entries as `staging`. A failed read retains the compiler's
   * partial array when available. A null array means no load information was available.
   */
  stagingLoads(
    entryId: string,
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieResult<
    readonly (IAutoMovieStagedLoad | null)[],
    IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>,
    readonly (IAutoMovieStagedLoad | null)[] | null
  >;
  /**
   * Map an interval of the staging to this play's visible production seconds.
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
   * The motion is read only when the camera frames a body. A refusal
   * of the focus or of an unread pose is left to layer.
   */
  layerCamera(
    entryId: string,
    productionSecond: number,
  ): IAutoMovieResult<Pick<IAutoMovieFilmView, "camera" | "projection">, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
  /**
   * Read the bodies of a layer without its picture.
   *
   * They are also given where the layer has no picture because its camera has no place.
   *
   * @param bodies Ids of the bodies that are read, for a caller that needs only
   *   a few. Their holders are computed with them, and the sample holds every
   *   other body as `absent`. An id of no body chooses nothing. Absent, every
   *   body is read.
   */
  layerStaged(
    entryId: string,
    productionSecond: number,
    bodies?: readonly string[],
  ): IAutoMovieResult<IAutoMovieFilmView.IStaged, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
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
    readonly component: IAutoMovieSequenceShot.IContinuity["component"];
    /**
     * What the comparison covers: `links` are the places of the links of the body in the
     * world, and `values` its coordinates.
     */
    readonly compared: "links" | "values";
    /** The link or the coordinate that `change` belongs to. */
    readonly part: string;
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
     * Corresponding interval on the clock of the staging.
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
    /** Seconds on the clock of the play's staging. */
    readonly filmSecond: number;
  }

  export interface IFrame<View = IAutoMovieFilmView> {
    readonly productionSecond: number;
    /** Entry owning this instant on the central edit, null in a gap. */
    readonly live: string | null;
    /** Entry or clip that takes most of the picture among the plays, live on ties and null without a play. */
    readonly shown: string | null;
    readonly picture:
      | IAutoMovieFilmLayer<View>
      | IAutoMovieFilmBlend<View>
      | IAutoMovieFilmStack<View>
      | IAutoMovieFilmFiller;
  }
}
