import type { IAutoMovieSequenceDisplay } from "../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMoviePlaybackEditorialMarker } from "../production/timeline/IAutoMoviePlaybackEditorialMarker";
import type { IAutoMovieProductionFrameRate } from "../production/timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieDeliveredCutEntry } from "../render/scene/IAutoMovieDeliveredCutEntry";
import type { IAutoMovieExportFile } from "./IAutoMovieExportFile";

/**
 * A finished cut to hand to an editing application as an OpenTimelineIO file.
 *
 * Take `frameRate` and `cut` from the same render, `sequence` from the cut
 * that render drew and `markers` from
 * `AutoMovieCoreEditorial.sequenceEditorialMarkerTimeline`.
 */
export interface IAutoMovieExportTimeline {
  /** Name the timeline opens under. */
  readonly name: string;

  /** OpenTimelineIO release whose schema versions the file uses. */
  readonly schema: "0.18.1";

  /** Exact rate of the delivered picture. */
  readonly frameRate: IAutoMovieProductionFrameRate;

  /**
   * One row per entry of `sequence`, in order.
   *
   * @minItems 1
   */
  readonly cut: readonly IAutoMovieDeliveredCutEntry[];

  /** The admitted cut the rows were drawn from. */
  readonly sequence: IAutoMovieSequenceDisplay;

  /** Retained marker plays on the output clock. */
  readonly markers: readonly IAutoMoviePlaybackEditorialMarker[];

  /** The picture files the clips reference. */
  readonly media:
    | IAutoMovieExportTimeline.IDelivered
    | IAutoMovieExportTimeline.IShots;
}
export namespace IAutoMovieExportTimeline {
  /**
   * Every clip reads its own frames of the one rendered film, whose transitions
   * and retimes are already in the picture.
   */
  export interface IDelivered {
    /** Media binding discriminant. */
    readonly type: "delivered";

    /** Film file relative to the timeline file, with forward slashes. */
    readonly path: string;
  }

  /** Every clip reads its shot's own take and keeps its trim and handles. */
  export interface IShots {
    /** Media binding discriminant. */
    readonly type: "shots";

    /** Take per shot id. A null or absent shot becomes a missing reference. */
    readonly shots: Readonly<Record<string, IShot | null>>;
  }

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
    readonly losses: ILoss[];
  }

  /** One piece of the cut the file states less exactly than the film. */
  export interface ILoss {
    /**
     * `transition`: a fade written as a custom transition. `media`: a clip with
     * no media. `handle`: media shorter than the clip and its transition read.
     * `frame`: a boundary between two frames, written at the nearest. `marker`:
     * a marker outside every written clip.
     */
    readonly kind: "transition" | "media" | "handle" | "frame" | "marker";

    /** Input path of the affected entry or marker. */
    readonly path: string;

    /** What the recipient sees instead. */
    readonly reason: string;
  }
}
