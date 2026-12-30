import type { IAutoMovieBuildup } from "../../buildup/IAutoMovieBuildup";
import type { IAutoMovieCompilerFilm } from "../../compiler";
import type { IAutoMovieCompilerFinding } from "../../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieFilmSound } from "../../production/delivery/IAutoMovieFilmSound";
import type { IAutoMoviePlaybackEvent } from "../../production/timeline/IAutoMoviePlaybackEvent";
import type { IAutoMoviePlaybackTimeline } from "../../production/timeline/IAutoMoviePlaybackTimeline";
import type { IAutoMovieDeliveryContentAudit } from "../inspection/IAutoMovieDeliveryContentAudit";
import type { IAutoMovieInspectionDrawable } from "../inspection/IAutoMovieInspectionDrawable";
import type { IAutoMovieInspectionPass } from "../inspection/IAutoMovieInspectionPass";
import type { IAutoMovieRasterLabelFont } from "../scene/IAutoMovieRasterLabelFont";
import type { IAutoMovieCaptureInstant } from "./IAutoMovieCaptureInstant";
import type { IAutoMovieMixFilmSound } from "./IAutoMovieMixFilmSound";

/**
 * What a host learns about a subject from the page before a capture is planned.
 * It gives the clock, the raster and what can be drawn.
 *
 * A subject is a scene, a set of identity paths and the marks its owner
 * supplies; nothing here names what kind of thing it is.
 * `AutoMovieRenderCapture.plan` checks a request against it. A view, time, mark
 * kind or sweep the subject cannot give is refused before anything is drawn.
 */
export interface IAutoMovieCaptureSubject
  extends IAutoMovieCaptureSubject.IIdentity {
  /**
   * Authored soundtrack and content obligations for the delivery host, when
   * declared.
   */
  delivery?: IAutoMovieDeliveryContentAudit.IIntent;

  /**
   * The film's adopted sound list, which the delivery host mixes into the
   * soundtrack it encodes, when declared.
   */
  sound?: IAutoMovieFilmSound;

  /**
   * The events the film's shots realize, lowered onto its frame grid, which
   * the delivery host mixes with `sound`, or alone without it, when the film
   * declares any.
   */
  soundEvents?: IAutoMovieMixFilmSound.IEvents;

  /** Scheduled sound and the findings of occurrences the subject could not schedule. */
  soundEventPreparation?: IAutoMovieMixFilmSound.IEventPreparation;

  /**
   * JSON-serializable pre-resolved trajectories, room spans, and findings for
   * authored `sound` items that resolve from a `source` without an explicit
   * `place`.
   */
  soundSourcePreparation?: IAutoMovieMixFilmSound.ISourcePreparation | undefined;

  /**
   * The film's cut on the output clock: its sequence entries with their starts
   * and played spans. The delivery host records it against the frames it draws.
   * Absent when the subject has no sequence.
   */
  cut?: IAutoMoviePlaybackTimeline;

  /**
   * Encoded frames supplied by the page for a compiled production.
   *
   * Preserve frame indices across the page boundary. Refuse a rate or end
   * inconsistent with the subject. Omit for a subject without a production.
   */
  readonly schedule?: IAutoMovieCompilerFilm.ISchedule;

  /** Ordered preparation and scheduling findings for the whole edit. Absent when none accompany the frames. */
  readonly scheduleFindings?: readonly IAutoMovieCompilerFinding[];

  /**
   * Names a named view may take: the subject's own views and the named
   * viewpoints the host fits, such as `front`. `film` and a camera by
   * coordinates need no name.
   */
  views: string[];

  /**
   * Every drawn object with its identity path and its world-space box in
   * metres, which a sweep groups into units and neighbours.
   */
  drawables: IAutoMovieInspectionDrawable[];

  /**
   * Every mark kind the subject's owners supply under the request, such as
   * `curve/section`; a `marks` pattern must match one.
   */
  marks: string[];

  /**
   * Every pass the subject can be drawn in, its own among them; a request's
   * `passes` must name one. Absent when the subject adds none to the
   * renderer's own.
   */
  passes?: IAutoMovieInspectionPass[];

  /**
   * Instants the subject names, such as a motion case's beats. A cell drawn at
   * the same second to the millisecond carries the instant's label in its
   * caption and record row. Absent names none.
   */
  instants?: IAutoMovieCaptureInstant[];

  /** Staged events, one for each play in the subject's sequence. */
  playedCues?: readonly IAutoMoviePlaybackEvent[];

  /**
   * The stages the subject assembles in, which a request's `stages` draws one
   * cell per stage of. Every part's pattern must match a drawable's path or one
   * of its `identities`. Absent declares no build-up.
   */
  buildup?: IAutoMovieBuildup;

  /**
   * The letters of its labels and captions, drawn from the font that its author
   * supplies, for the names that this description holds. Absent, the built-in set
   * of ASCII letters.
   */
  labelFont?: IAutoMovieRasterLabelFont;
}

/** Identity of a capture subject. */
export namespace IAutoMovieCaptureSubject {
  /** The subject's name, clock and still size. */
  export interface IIdentity {
    /**
     * Name of the subject, as the request's `subject` names it and the record
     * keeps it.
     */
    name: string;

    /**
     * Running time in seconds; the last frame is the last whole frame before
     * it.
     */
    durationSeconds: number;

    /**
     * Frames per second of the subject's own grid, which event and cut windows
     * count in.
     */
    fps: number;

    /** Width in pixels of every still drawn of the subject. */
    width: number;

    /** Height in pixels of every still drawn of the subject. */
    height: number;
  }
}
