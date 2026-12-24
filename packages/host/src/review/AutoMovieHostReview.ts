import { readReviewObservation } from "../internal/review/readReviewObservation";
import { recordReviewPlayback } from "../internal/review/recordReviewPlayback";
import { reviewPublishedFile } from "../internal/review/reviewPublishedFile";
import type { IAutoMovieHostReviewObservation } from "./IAutoMovieHostReviewObservation";

/** Public operations for inspector playback and file-bound review receipts. */
export namespace AutoMovieHostReview {
  /** Inspector playback recording options. */
  export interface IInspectorOptions {
    /** URL of the inspector page to record. */
    url: string;
    /** Wall-clock playback seconds to record. */
    seconds: number;
    /** The output directory, or null to use the default. */
    out: string | null;
    /** Longest silence while waiting for the page and its controls, milliseconds. */
    timeout?: number;
  }

  /** File-bound mark, rebind or replay options. */
  export interface IFileOptions {
    /** The production artifact to review, when supplied. */
    file: string | null;
    /** The saved mark to rebind or replay, when supplied. */
    mark: string | null;
    /** The point or range requested for review, when supplied. */
    requested: IAutoMovieHostReviewObservation["requested"] | null;
    /** Reviewer notes to store, when supplied. */
    note: string | null;
    /** The reviewer identity stored in the observation. */
    reviewer: IAutoMovieHostReviewObservation["reviewer"];
    /** The reviewer's decision on the requested scope. */
    decision: IAutoMovieHostReviewObservation["decision"];
    /** The playback or frame scope the reviewer actually inspected. */
    viewed: IAutoMovieHostReviewObservation["viewed"];
    /** The output directory, or null to use the default. */
    out: string | null;
    /**
     * The points to pick, as the `pick` request key spells them, such as
     * `0.4:0.6,0.5:0.9`. Absent picks nothing, except that a rebind picks the
     * earlier mark's points again.
     */
    pick?: string;
    /**
     * The view the points lie in, as the `views` request key spells one.
     * Absent, a rebind takes the earlier mark's, and a new mark takes `film`,
     * the picture that was delivered.
     */
    view?: string;
    /**
     * The subject module a pick is drawn from. Absent, a rebind takes the
     * earlier mark's; a new mark with `pick` needs it.
     */
    module?: string;
    /**
     * The props file handed to that module. Absent, a rebind that takes the
     * earlier module takes its props too.
     */
    props?: string;
  }

  /** Admitted inspector playback recording. */
  export interface IInspectorOperation extends IInspectorOptions {
    /** Discriminates an inspector recording. */
    type: "inspector";
  }

  /** Admitted new mark at a selected time of a published file. */
  export interface ICreateMark extends IFileOptions {
    /** Discriminates a new mark. */
    type: "create";
    /** The published production artifact to mark. */
    file: string;
    /** A new mark names no earlier receipt. */
    mark: null;
    /** The film second or half-open range to mark. */
    requested: IAutoMovieHostReviewObservation["requested"];
    /** Reviewer notes to store. */
    note: string;
  }

  /**
   * Admitted explicit rebind of an earlier mark to a selected time of a file.
   *
   * A null `note` reuses the earlier receipt's note.
   */
  export interface IRebindMark extends IFileOptions {
    /** Discriminates a rebind. */
    type: "rebind";
    /** The published production artifact to mark. */
    file: string;
    /** The earlier receipt to rebind. */
    mark: string;
    /** The film second or half-open range to mark. */
    requested: IAutoMovieHostReviewObservation["requested"];
  }

  /**
   * Admitted replay of an earlier mark.
   *
   * A non-null `file` replaces the receipt's file, such as an archived copy.
   * Where its SHA-256 is not the recorded one, its frames are shown with a line
   * that says so.
   */
  export interface IReplayMark extends IFileOptions {
    /** Discriminates a replay. */
    type: "replay";
    /** The earlier receipt to replay. */
    mark: string;
    /** A replay selects the receipt's own time. */
    requested: null;
    /** A replay keeps the receipt's note. */
    note: null;
    /** A replay keeps the receipt's reviewer. */
    reviewer: null;
    /** A replay keeps the receipt's decision. */
    decision: null;
    /** A replay keeps the receipt's viewed scope. */
    viewed: null;
  }

  /** One admitted file review operation. */
  export type IFileOperation = ICreateMark | IRebindMark | IReplayMark;

  /** The admitted inspector or file review option shape. */
  export type IOptions = IInspectorOperation | IFileOperation;

  /** Inputs for creating, rebinding or replaying a file review mark. */
  export interface IReviewFileProps {
    /** The file review operation, used as given. */
    options: IFileOperation;

    /** The production root for user paths and project-installed packages. */
    root: string;

    /**
     * Process environment used to resolve FFmpeg on replay and Chromium for a
     * pick.
     */
    env: Readonly<Record<string, string | undefined>>;

    /**
     * Draws the one capture cell a picked mark records. Absent, the
     * production draws the requested cell directly.
     */
    capture?: IPickCapture;
  }

  /** A single pick requested by a mark. */
  export interface IPickCaptureInput {
    module: string;
    props: string | null;
    out: string;
    subject: string;
    seconds: number;
    /** The view the points lie in. */
    view: string;
    points: string;
  }

  /**
   * Capture one picked cell, or tell why it was not drawn. It rejects points or
   * a view that it cannot read.
   */
  export type IPickCapture = (
    input: IPickCaptureInput,
  ) => Promise<IPickCaptureRecord | IPickCaptureMiss>;

  /** A picked cell that was not drawn. */
  export interface IPickCaptureMiss {
    /** Why there is no picture under the points. */
    reason: string;
  }

  /** The capture record a pick capture wrote. */
  export interface IPickCaptureRecord {
    /** The record file's absolute path. */
    file: string;

    /** The record's text, exactly as written to the file. */
    text: string;
  }

  /** Inputs for recording inspector playback. */
  export interface IPlaybackProps {
    /** Playwright's `chromium`, loaded from the production. */
    chromium: unknown;

    /** URL of the inspector page to record. */
    url: string;

    /** Wall-clock seconds observed after Play is pressed. */
    seconds: number;

    /**
     * Milliseconds the page may be silent while it loads, and then before each
     * control appears. Each progress report of the page starts them again.
     *
     * @default 600_000
     */
    timeout?: number;

    /** Folder the video is written into. */
    out: string;

    /** The environment, read for `CHROME_PATH`. */
    env: Readonly<Record<string, string | undefined>>;
  }

  /** One reading of the inspector time readout. */
  export interface IPlaybackReading {
    /** Wall-clock seconds elapsed since Play was pressed. */
    elapsedSeconds: number;
    /** The time readout displayed by the inspector. */
    text: string;
  }

  /** Inspector playback recording and page errors. */
  export interface IPlaybackRecord {
    /** Path of the recorded video file. */
    video: string;

    /** Each reading of the time readout, with wall seconds since Play. */
    readings: IPlaybackReading[];

    /** The page's script errors. */
    errors: string[];
  }

  /**
   * Create, rebind or replay a review receipt for a published file.
   *
   * Point picks draw a single current-source frame. The receipt records the
   * capture path and digest. A pick needs an instant, a subject module and
   * valid points before any receipt is written. A cell that cannot be drawn is
   * told, and the mark is written without picks.
   *
   * @param props The operation, the production root, the environment and an
   *   optional pick capture.
   * @returns The receipt written, or the replayed one.
   */
  export async function reviewFile(
    props: AutoMovieHostReview.IReviewFileProps,
  ): Promise<IAutoMovieHostReviewObservation> {
    return reviewPublishedFile(props);
  }

  /** Record real-time playback of an inspector page. */
  export async function recordPlayback(
    props: AutoMovieHostReview.IPlaybackProps,
  ): Promise<AutoMovieHostReview.IPlaybackRecord> {
    return recordReviewPlayback(props);
  }

  /** Admit one stored review receipt and its selected scope. */
  export function readObservation(
    value: unknown,
  ): IAutoMovieHostReviewObservation {
    return readReviewObservation(value);
  }
}
