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

import * as prepareEnvironmentMediaModule from "../internal/lighting/prepareEnvironmentMedia";
import { listPlaybackGaps } from "../internal/presentation/listPlaybackGaps";
import { placeRequest } from "../internal/presentation/placeRequest";
import { readShownEntry } from "../internal/presentation/readShownEntry";
import * as prepareCrossingRouteModule from "../internal/reader/prepareCrossingRoute";
import * as preparePlacePopulationModule from "../internal/reader/preparePlacePopulation";
import * as prepareWallReleasesModule from "../internal/reader/prepareWallReleases";
import * as selectShotOccurrencesModule from "../internal/reader/selectShotOccurrences";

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
   * @returns A `presentation` finding when the request lies outside the film or ends no later
   *   than it starts.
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

  /**
   * Prepare a crossing-interval route evaluator over separately declared spaces
   * joined by moving ports and timed controls (`#8813`).
   */
  export function prepareCrossingRoute(
    props: prepareCrossingRouteModule.prepareCrossingRoute.IProps,
  ): prepareCrossingRouteModule.prepareCrossingRoute.IHandle {
    return prepareCrossingRouteModule.prepareCrossingRoute(props);
  }

  /**
   * Select the conservative subset of compiled environment placements and rest
   * draws demanded by a shot's active pass volumes (`#8819`).
   */
  export function selectShotOccurrences(
    props: selectShotOccurrencesModule.selectShotOccurrences.IProps,
  ): selectShotOccurrencesModule.selectShotOccurrences.IResult {
    return selectShotOccurrencesModule.selectShotOccurrences(props);
  }

  /**
   * Prepare the timed releasable wall pieces of a compiled environment once per
   * shot, evaluating only the walls that hold an accepted piece (`#8818`).
   *
   * @returns The walls beside every error of the layout, or `null` without either.
   */
  export function prepareWallReleases(
    props: prepareWallReleasesModule.prepareWallReleases.IProps,
  ): prepareWallReleasesModule.prepareWallReleases.IHandle | null {
    return prepareWallReleasesModule.prepareWallReleases(props);
  }

  /**
   * Resolve a place-bound population across seats, lanes, ground surfaces,
   * clear-area exclusions, and timed hero handoffs (`#8817`, `#8820`).
   */
  export function preparePlacePopulation(
    props: preparePlacePopulationModule.preparePlacePopulation.IProps,
  ): preparePlacePopulationModule.preparePlacePopulation.IResult {
    return preparePlacePopulationModule.preparePlacePopulation(props);
  }

  /**
   * Prepare shared water (`#8829`) and enclosed-air (`#8831`) media and
   * precipitation queries once per environment declaration.
   */
  export function prepareEnvironmentMedia(
    decl: Parameters<typeof prepareEnvironmentMediaModule.prepareEnvironmentMedia>[0],
  ): prepareEnvironmentMediaModule.prepareEnvironmentMedia.IHandle | null {
    return prepareEnvironmentMediaModule.prepareEnvironmentMedia(decl);
  }
}
