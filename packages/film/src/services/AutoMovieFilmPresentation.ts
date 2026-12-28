import type {
  AutoMovieCompilerSide,
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmView,
  IAutoMoviePlayback,
  IAutoMovieProductionReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { listPlaybackGaps } from "../internal/presentation/listPlaybackGaps";
import { placeRequest } from "../internal/presentation/placeRequest";
import { readShownEntry } from "../internal/presentation/readShownEntry";

/** Tell which frames, entries and pictures of a finished film were shown at a second. */
export namespace AutoMovieFilmPresentation {
  /** A place in a published film, and what is known of the film. */
  export interface IPlaceProps {
    /** The audit of the published file, or `null` when none was kept. */
    readonly audit: IAudit | null;

    /** Lowercase SHA-256 of the file as it is now. An audit of other bytes tells nothing of it. */
    readonly sha256: string;

    /** The cut that the render reported, whatever it holds. */
    readonly cut: unknown;
    readonly requested: IRequested;
  }

  /** What placing a request reads of a delivery audit. */
  export interface IAudit {
    readonly source: Pick<IAutoMovieDeliveryContentAudit.ISource, "sha256">;
    readonly expected: Pick<
      IAutoMovieDeliveryContentAudit.IPropsExpected,
      "frameCount" | "frameRate"
    >;
    readonly streams: Pick<IAutoMovieDeliveryContentAudit.IStreams, "video">;
  }

  /** One film second, or a half-open interval of them. */
  export interface IRequested {
    readonly from: number;

    /** Excluded end, or `null` for one second. */
    readonly to: number | null;
  }

  /** Where a request lies in the film. */
  export interface IPlacement {
    /**
     * The decoded frames that the request touches, or `null` when the audit does not prove a
     * continuous grid of frames for these bytes.
     */
    readonly observed: IObserved | null;

    /** The second at which the first of them starts, or the asked second without a grid. */
    readonly second: number;
    readonly cut: IResolvedCut | IUnassignedCut;
  }

  /** Decoded frames from the first up to the end. */
  export interface IObserved {
    readonly firstFrame: number;
    readonly endFrame: number;

    /** How many frames the film has. */
    readonly frameCount: number;
    readonly start: IAutoMovieDeliveryContentAudit.ITimestamp;
    readonly end: IAutoMovieDeliveryContentAudit.ITimestamp;
  }

  /** The one entry of the edit that owns all the frames. */
  export interface IResolvedCut {
    readonly success: true;

    /** Its position in the edit, gaps included. */
    readonly entry: number;
    readonly shot: string;
  }

  /** No single entry owns the frames. */
  export interface IUnassignedCut {
    readonly success: false;

    /** `ambiguous` over an edit or a transition, and `unavailable` without a complete cut. */
    readonly type: "ambiguous" | "unavailable";
    readonly reason: string;
  }

  /**
   * Find the decoded frames and the entry of the edit at a second or an interval of a
   * published film.
   *
   * A request takes in every frame that it touches. Edits are compared on whole frames, and
   * only a transition that reaches beyond its entry on seconds.
   *
   * @returns A `presentation` finding when the request lies outside the film.
   */
  export function place(
    props: IPlaceProps,
  ): IAutoMovieResult<IPlacement, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
    return placeRequest(props);
  }

  /** Frames of a film that were left out between two shown ones. */
  export interface IGap {
    /** The film second of the last frame before them. */
    readonly from: number;

    /** The film second of the first frame after them. */
    readonly to: number;

    /** How many frames of the film lie between. */
    readonly frames: number;
  }

  /**
   * List where a playback left out frames: two frames shown in a row that lie more than two
   * frames of the film apart. A step back is a repetition or a seek and leaves nothing out.
   *
   * @param frames The frames in the order they were shown.
   * @param frameRate Frames of the film in a second.
   */
  export function gaps(
    frames: readonly Pick<IAutoMoviePlayback.IFrame, "mediaTime">[],
    frameRate: number,
  ): IGap[] {
    return listPlaybackGaps(frames, frameRate);
  }

  /** One play of an edit at a limit of the film's clock. */
  export interface IEntryProps {
    readonly production: Pick<IAutoMovieProductionReader, "present" | "layerStaged">;
    readonly entryId: string;

    /** Second of the film. */
    readonly second: number;

    /** Which limit of the second: `left` shows what ends there. */
    readonly side: AutoMovieCompilerSide;
  }

  /**
   * Read the bodies of a play as the picture at a limit shows them.
   *
   * Where the picture shows other plays only, the play is read alone. The findings of the
   * picture come before those of the play.
   */
  export function entry(
    props: IEntryProps,
  ): IAutoMovieResult<IAutoMovieFilmView.IStaged, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
    return readShownEntry(props);
  }
}
