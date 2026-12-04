import type {
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFolderOpenProps,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";
import type {
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderDrawSession,
  IAutoMovieRenderDrawActivity,
} from "@automovie/render";
import type { AutoMovieCliCaptureBackend } from "./AutoMovieCliCaptureBackend";
import type { IAutoMovieCliCaptureHostInput } from "./IAutoMovieCliCaptureHostInput";
import type { IAutoMovieCliCaptureSessionInput } from "./IAutoMovieCliCaptureSessionInput";
import type { IOpenedCaptureHost } from "../internal/capture/IOpenedCaptureHost";
import { capturePreparedSession } from "../internal/capture/capturePreparedSession";
import { closeCaptureHost } from "../internal/capture/closeCaptureHost";
import { openCaptureHost } from "../internal/capture/openCaptureHost";
import { openCaptureSession } from "../internal/capture/openCaptureSession";

/**
 * The Node host that draws a production's subjects in headless Chromium: one
 * built draw page, one browser, and any number of sessions, captures and
 * renders through them.
 *
 * `open` loads `@automovie/render`, `vite` and `playwright-core` from the
 * production, builds and serves the draw page for a subject module, and
 * launches Chromium with the asked backend. Each `capture` opens a fresh page
 * with the subject and props injected before it loads, describes the subject,
 * plans the request against it, and runs the capture core with
 * `node:fs/promises` as storage and the page's draw function as the draw, so
 * every saved picture comes from the draw function. `close` ends the browser
 * and the server and deletes the built page. `session` opens one subject for
 * any other host that draws through the page, such as
 * `AutoMovieCliRender.renderVideo`. The `automovie capture` and `automovie
 * render` commands use one host for one subject; a package with many subjects,
 * such as the motion cases, uses one host for all of them.
 *
 * ```ts
 * const host = await AutoMovieCliCaptureHost.open({
 *   root,
 *   module: "src/subjects.ts",
 *   backend: "software",
 *   env: process.env,
 * });
 * try {
 *   const record = await host.capture({ request, props: null });
 * } finally {
 *   await host.close();
 * }
 * ```
 */
export class AutoMovieCliCaptureHost {
  /**
   * The production's `@automovie/render`, which drew the page; a host that
   * draws through `session` uses it for the rules it applies.
   */
  public readonly render: AutoMovieCliCaptureHost.IRender;

  /**
   * The backend and Chromium version, such as `swiftshader; Chromium
   * 131.0.6778.33`.
   */
  public readonly backend: string;

  private constructor(private readonly state: IOpenedCaptureHost) {
    this.render = state.render;
    this.backend = state.backend;
  }

  /**
   * Load the production's packages, build and serve the draw page for the
   * subject module, and launch Chromium.
   *
   * It validates the optional draw-session budget before acquiring resources.
   * It rejects naming a package the production lacks, a missing module, a
   * failed build, and a missing Chromium with the command that installs it;
   * whatever was started before the failure is stopped.
   */
  public static async open(
    props: AutoMovieCliCaptureHost.OpenProps,
  ): Promise<AutoMovieCliCaptureHost> {
    return new AutoMovieCliCaptureHost(await openCaptureHost(props));
  }

  /**
   * Open a fresh page of the served draw page with a subject and its props
   * injected before it loads, and describe the subject through it.
   *
   * The returned session owns the page; the caller closes it. An uncaught
   * browser error during initialization rejects immediately with the original
   * cause and logs its stack; console errors are forwarded too. A page that
   * installs no draw function or cannot describe its subject rejects, and the
   * page is closed first.
   */
  public async session(
    props: IAutoMovieCliCaptureSessionInput,
  ): Promise<AutoMovieRenderDrawSession> {
    return openCaptureSession(this.state, props);
  }

  /**
   * Capture one subject: open a page with the subject and props injected, plan
   * the request against what it describes, and draw every cell into the folder
   * at `out`.
   *
   * A subject with a sound list is first handed its dialogue mouths: its lines
   * are read from the production root, admitted on the clock
   * `AutoMovieRenderVideo.frameRate` gives its frame rate, and planned by
   * `AutoMovieRenderAudio.planDialogueMouths`, as the delivery render plans
   * them, so a still shows the mouth the delivered frame at the same second
   * shows. A line the admission refuses fails the capture. The revision
   * recorded is the production's git commit. With `resume`, every drawn still
   * is journaled, and with its `reuse` the folder keeps the previous capture's
   * files so the stills an interrupted run of the same capture proved are
   * reused instead of drawn. It rejects what the planner or the folder refuses
   * before anything is drawn, and a page that installs no draw function; the
   * page is closed on every outcome.
   */
  public async capture(
    props: IAutoMovieCliCaptureHostInput,
  ): Promise<IAutoMovieCaptureCompleteRecord> {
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

/** Options accepted by `AutoMovieCliCaptureHost.open`. */
export namespace AutoMovieCliCaptureHost {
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
    | "vite-build"
    | "vite-preview"
    | "chromium-launch"
    | "source-digest"
    | "browser-new-page"
    | "capture-run";

  /** The host is about to start a capture operation. */
  export interface IRequested {
    type: "requested";
    stage: Stage;
  }

  /** A capture operation completed successfully. */
  export interface IAcknowledged {
    type: "acknowledged";
    stage: Stage;
    elapsedMilliseconds: number;
  }

  /** Input for loading the draw page and launching the capture browser. */
  export interface OpenProps {
    /** The production's root folder. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** How the browser draws. */
    backend: AutoMovieCliCaptureBackend;

    /** The environment, read for `CHROME_PATH`. */
    env: Readonly<Record<string, string | undefined>>;

    /**
     * Per-call milliseconds for page navigation, draw-function readiness,
     * subject creation and drawing. Defaults to 120,000. Invalid timer delays
     * fail before resources are acquired.
     */
    timeout?: number;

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
  export interface IAudio {
    /**
     * Admit film dialogue receipts and place decoded lines on the film clock.
     *
     * @param props The film sound, clock, frame count and file reader.
     * @returns Admitted lines in list order, with speech spans and samples.
     */
    admitDialogue(
      props: IAdmitDialogueInput,
    ): Promise<IAutoMovieMixFilmSound.ILine[]>;

    /**
     * Plan dialogue mouths from admitted lines and speaker-to-actor bindings.
     *
     * @param props The admitted lines, speaker bindings and frame rate.
     * @returns The film's dialogue mouth track.
     */
    planDialogueMouths(
      props: IPlanDialogueMouthsInput,
    ): IAutoMovieDialogueMouthTrack;
  }

  /** What dialogue admission reads: the film sound, clock, frames and reader. */
  export type IAdmitDialogueInput = Pick<
    IAutoMovieMixFilmSound.IProps,
    "sound" | "frameRate" | "totalFrames" | "read"
  >;

  /** What mouth planning reads. */
  export interface IPlanDialogueMouthsInput {
    /** The admitted dialogue lines. */
    lines: readonly IAutoMovieMixFilmSound.ILine[];

    /** The speaker-to-actor bindings. */
    speakers: readonly IAutoMovieDialogueSpeakerBinding[];

    /** The frame rate the lines were admitted at. */
    frameRate: IAutoMovieProductionFrameRate;
  }

  /** The capture operations of `AutoMovieRenderCapture`. */
  export interface ICapture {
    /**
     * Plan a capture as data before anything is drawn.
     *
     * @param props The request and the subject it is checked against.
     * @returns The plan's cells and layout.
     */
    plan(props: IAutoMovieCapturePlanProps): IAutoMovieCapturePlan;

    /**
     * Draw a planned capture and write its stills, contact sheets and record
     * into its opened folder.
     *
     * @param props The plan, the draw function and the folder.
     * @returns The capture's complete record.
     */
    run(
      props: IAutoMovieRunCaptureProps,
    ): Promise<IAutoMovieCaptureCompleteRecord>;
  }

  /** The folder operation of `AutoMovieRenderCaptureFolder`. */
  export interface ICaptureFolder {
    /**
     * Open a capture's folder, refusing files the previous capture did not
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
     * Inject the props, load the draw page, wait for its draw function and
     * describe its subject.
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
    frameRate(fps: number): readonly [number, number];
  }
}
