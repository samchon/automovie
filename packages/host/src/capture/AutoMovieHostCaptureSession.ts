import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFolderOpenProps,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieRunCaptureProps,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type {
  AutoMovieRenderAudio,
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderDrawSession,
  IAutoMovieRenderDrawActivity,
} from "@automovie/render";

import type { IOpenedCaptureHost } from "../internal/capture/IOpenedCaptureHost";
import { capturePreparedSession } from "../internal/capture/capturePreparedSession";
import { closeCaptureHost } from "../internal/capture/closeCaptureHost";
import { openCaptureHost } from "../internal/capture/openCaptureHost";
import { openCaptureSession } from "../internal/capture/openCaptureSession";
import type { AutoMovieHostCaptureBackend } from "./AutoMovieHostCaptureBackend";
import type { IAutoMovieHostCaptureInput } from "./IAutoMovieHostCaptureInput";
import type { IAutoMovieHostCaptureSessionInput } from "./IAutoMovieHostCaptureSessionInput";

/**
 * Share one built draw page and Chromium instance across subject sessions.
 *
 * Call `close` to stop the browser and server and delete the built page.
 */
export class AutoMovieHostCaptureSession {
  /** The production's Render package used by the draw page. */
  public readonly render: AutoMovieHostCaptureSession.IRender;

  /** Backend and Chromium version recorded with the capture. */
  public readonly backend: string;

  private constructor(private readonly state: IOpenedCaptureHost) {
    this.render = state.render;
    this.backend = state.backend;
  }

  /**
   * Open a draw page and launch Chromium with the production's packages.
   *
   * Release acquired resources on failure. A missing browser reports its
   * install command.
   */
  public static async open(
    props: AutoMovieHostCaptureSession.IOpenProps,
  ): Promise<AutoMovieHostCaptureSession> {
    return new AutoMovieHostCaptureSession(await openCaptureHost(props));
  }

  /**
   * Open a fresh page and inject the subject and props before it loads.
   *
   * The caller owns the session. On initialization failure, close the page and
   * surface the original error.
   */
  public async session(
    props: IAutoMovieHostCaptureSessionInput,
  ): Promise<AutoMovieRenderDrawSession> {
    return openCaptureSession(this.state, props);
  }

  /**
   * Draw one subject's requested cells and close its session.
   *
   * Use the delivery clock and mouth plan for dialogue stills. Record the
   * production revision. With resume enabled, journal draws and reuse only
   * stills verified for the same capture.
   */
  public async capture(
    props: IAutoMovieHostCaptureInput,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieCaptureCompleteRecord,
      | IAutoMovieVideoEncodingError
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError,
      IAutoMovieCaptureCompleteRecord | null
    >
  > {
    const session: AutoMovieRenderDrawSession = await this.session({
      subject: props.request.subject,
      props: props.props,
    });
    return capturePreparedSession(this.state, session, props);
  }

  /** End the browser, stop the server and delete the built page. */
  public async close(): Promise<void> {
    return closeCaptureHost(this.state);
  }
}

/** Options accepted by `AutoMovieHostCaptureSession.open`. */
export namespace AutoMovieHostCaptureSession {
  /** Receive host and draw activity synchronously as the capture proceeds. */
  export type Observer = (activity: Activity) => void;

  /** A requested operation or its successful completion. */
  export type Activity =
    | IAutoMovieRenderDrawActivity
    | IRequested
    | IAcknowledged;

  /** Host operations outside the draw-session protocol. */
  export type Stage =
    | "capture-command"
    | "vite-serve"
    | "chromium-launch"
    | "source-digest"
    | "browser-new-page"
    | "capture-run";

  /** The host is about to start a capture operation. */
  export interface IRequested {
    /** Discriminates a starting operation. */
    type: "requested";

    /** The operation about to start. */
    stage: Stage;
  }

  /** A capture operation completed successfully. */
  export interface IAcknowledged {
    /** Discriminates a completed operation. */
    type: "acknowledged";

    /** The operation that completed. */
    stage: Stage;

    /** Milliseconds the operation took, by `performance.now()`. */
    elapsedMilliseconds: number;
  }

  /** Input for loading the draw page and launching the capture browser. */
  export interface IOpenProps {
    /** Production directory used to resolve the module and host packages. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** The graphics backend Chromium draws with. */
    backend: AutoMovieHostCaptureBackend;

    /** The environment, read for `CHROME_PATH`. */
    env: Readonly<Record<string, string | undefined>>;

    /**
     * The time each page or draw operation may take, in milliseconds.
     *
     * Defaults to 120,000.
     */
    timeout?: number;

    /**
     * Reuse prepared-skin archives across this host's sessions.
     *
     * The host keeps an explicit in-memory identity→archive-bytes handle,
     * filled read-through from its page server's skin store and shared by
     * every `session` and `capture` of this invocation. The handle is
     * byte-bounded and is released by `close`; nothing is retained beyond the
     * host's lifetime.
     */
    reuseSkinArchives?: boolean;

    /** Native beauty samples per side, defaulting to two. */
    supersample?: 1 | 2;

    /** Receive capture activity. The observer must return normally. */
    observe?: Observer;
  }

  /** The render package's operations a capture reads from its host. */
  export interface IRender {
    /** Dialogue admission and mouth planning (`AutoMovieRenderAudio`). */
    readonly AutoMovieRenderAudio: IAudio;

    /** Capture planning and drawing (`AutoMovieRenderCapture`). */
    readonly AutoMovieRenderCapture: ICapture;

    /** The capture's output folder (`AutoMovieRenderCaptureFolder`). */
    readonly AutoMovieRenderCaptureFolder: ICaptureFolder;

    /** The draw page's session (`AutoMovieRenderDrawSession`). */
    readonly AutoMovieRenderDrawSession: IDrawSession;

    /** The presentation rate (`AutoMovieRenderVideo`). */
    readonly AutoMovieRenderVideo: IVideo;
  }

  /** The dialogue operations of `AutoMovieRenderAudio`. */
  export type IAudio = Pick<
    typeof AutoMovieRenderAudio,
    "admitDialogue" | "planDialogueMouths"
  >;

  /** What dialogue admission reads: the film sound, clock, frames and reader. */
  export type IAdmitDialogueInput = Pick<
    IAutoMovieMixFilmSound.IProps,
    "sound" | "frameRate" | "totalFrames" | "read"
  >;

  /** What mouth planning reads. */
  export type IPlanDialogueMouthsInput =
    AutoMovieRenderAudio.IPlanDialogueMouthsProps;

  /** The capture operations of `AutoMovieRenderCapture`. */
  export interface ICapture {
    /**
     * Admit capture layout before any drawing.
     *
     * @param props The request and the subject it is checked against.
     * @returns The plan's cells and layout or its admission findings.
     */
    plan(
      props: IAutoMovieCapturePlanProps,
    ): IAutoMovieResult<
      IAutoMovieCapturePlan,
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError,
      null
    >;

    /**
     * Draw the plan and publish its stills, contact sheets and record.
     *
     * @param props The plan, the draw function and the folder.
     * @returns The capture record, with a finding if the comparison was refused.
     */
    run(
      props: IAutoMovieRunCaptureProps,
    ): Promise<
      IAutoMovieResult<
        IAutoMovieCaptureCompleteRecord,
        IAutoMovieCaptureAdmissionError
      >
    >;
  }

  /** The folder operation of `AutoMovieRenderCaptureFolder`. */
  export interface ICaptureFolder {
    /**
     * Open a capture folder, refusing files the previous capture did not
     * write.
     *
     * @param props The folder and the compared round.
     * @returns The opened folder.
     */
    open(
      props: IAutoMovieCaptureFolderOpenProps,
    ): Promise<AutoMovieRenderCaptureFolder>;
  }

  /** The session operation of `AutoMovieRenderDrawSession`. */
  export interface IDrawSession {
    /**
     * Inject props before loading the draw page and describing its subject.
     *
     * @param props The page, its props and the session timeout.
     * @returns The opened session.
     */
    open(
      props: AutoMovieRenderDrawSession.IOpenProps,
    ): Promise<AutoMovieRenderDrawSession>;
  }

  /** The rate operation of `AutoMovieRenderVideo`. */
  export interface IVideo {
    /**
     * FFmpeg's exact rational presentation rate for a numeric frame rate.
     *
     * @param fps The frame rate, frames per second.
     * @returns The rate as numerator and denominator.
     */
    frameRate(
      fps: number,
    ): IAutoMovieResult<
      IAutoMovieProductionFrameRate,
      IAutoMovieVideoEncodingError,
      null
    >;
  }
}
