import type { IAutoMovieSequenceDisplay } from "../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMovieCompilerFilm } from "../compiler/IAutoMovieCompilerFilm";
import type { IAutoMoviePlaybackEditorialMarker } from "../production/timeline/IAutoMoviePlaybackEditorialMarker";
import type { IAutoMovieProductionFrameRate } from "../production/timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieExportFile } from "./IAutoMovieExportFile";
import type { IAutoMovieExportTimelineDelivered } from "./IAutoMovieExportTimelineDelivered";
import type { IAutoMovieExportTimelineShots } from "./IAutoMovieExportTimelineShots";

/**
 * A finished cut to hand to an editing application as an OpenTimelineIO file.
 *
 * The sequence, markers and cut must come from the same admitted edit.
 */
export interface IAutoMovieExportTimeline {
  /** Name the timeline opens under. */
  readonly name: string;

  /**
   * OpenTimelineIO release that a caller had in mind.
   *
   * @deprecated It decides nothing. The writer states each schema at its newest
   *   version, and its `schemas` option names older ones.
   */
  readonly schema?: string;

  /** Exact rate of the delivered picture. */
  readonly frameRate: IAutoMovieProductionFrameRate;

  /**
   * One row per entry of `sequence`, in order.
   *
   * @minItems 1
   */
  readonly cut: readonly IAutoMovieCompilerFilm.ICutEntry[];

  /** The admitted cut the rows were drawn from. */
  readonly sequence: IAutoMovieSequenceDisplay;

  /** Retained marker plays on the output clock. */
  readonly markers: readonly IAutoMoviePlaybackEditorialMarker[];

  /** The picture files the clips reference. */
  readonly media:
    | IAutoMovieExportTimelineDelivered
    | IAutoMovieExportTimelineShots;
}
export namespace IAutoMovieExportTimeline {
  /** One shot's take. */
  export interface IShot {
    /** Media file relative to the timeline file, with forward slashes. */
    readonly path: string;

    /** Shot-local second shown by media frame 0. */
    readonly start: number;

    /**
     * Available media seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;

    /** Exact media frame rate. */
    readonly frameRate: IAutoMovieProductionFrameRate;

    /**
     * Source seconds the take already plays per media second. Omit when the
     * take runs at the shot's own speed.
     *
     * @exclusiveMinimum 0
     */
    readonly playbackRate?: number;
  }

  /** The written file and what it could not carry. */
  export interface IDelivery {
    /** The `.otio` document. Equal inputs give equal bytes. */
    readonly file: IAutoMovieExportFile;

    /** Losses in clip order, then marker order. */
    readonly losses: IAutoMovieExportTimeline.ILoss[];
  }

  /** One piece of the cut the file states less exactly than the film. */
  export interface ILoss {
    /**
     * `transition`: a fade written as a custom transition, a weight curve left
     * out, or two blends that overlap. `media`: a clip with no media. `handle`: media shorter than the clip and its transition read.
     * `frame`: a boundary between two frames, written at the nearest. `marker`:
     * a marker outside every written clip. `layer`: a clip above the entries that
     * covers more than in the film, or is shortened or left out.
     */
    readonly kind: "transition" | "media" | "handle" | "frame" | "marker" | "layer";

    /** Input path of the affected entry or marker. */
    readonly path: string;

    /** What the recipient sees instead. */
    readonly reason: string;
  }
}
