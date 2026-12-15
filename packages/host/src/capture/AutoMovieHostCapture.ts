import type { AutoMovieHostCaptureSession } from "./AutoMovieHostCaptureSession";
import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureAdmissionError,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieVideoEncodingError,
  IAutoMovieCaptureRequestSource,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionRequest,
  IAutoMovieResult,
  IAutoMovieRetainedFrameError,
} from "@automovie/interface";
import type { AutoMovieRenderCapture } from "@automovie/render";

import type { IAutoMovieHostChromium } from "./IAutoMovieHostChromium";

import { launchCaptureChromium } from "../internal/capture/launchCaptureChromium";
import { planCaptureChromiumLaunch } from "../internal/capture/planCaptureChromiumLaunch";
import { readCaptureRetainedFrames } from "../internal/capture/readCaptureRetainedFrames";
import { readCaptureVideoProbe } from "../internal/capture/readCaptureVideoProbe";
import { captureProduction } from "../internal/capture/captureProduction";
import type { AutoMovieHostCaptureBackend } from "./AutoMovieHostCaptureBackend";

/** Capture production subjects and read captured output. */
export namespace AutoMovieHostCapture {
  /** Findings from planning, drawing, decoding and comparing a capture. */
  export type IError =
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
    | IAutoMovieVideoEncodingError;

  /** Published stills and the operation that produced them. */
  export interface IOutput {
    record: IAutoMovieCaptureCompleteRecord;
    folder: string;
    source:
      | { type: "video"; ffmpeg: string }
      | { type: "draw"; backend: string; reused?: number; seal?: ISeal };
  }

  /** Manifest of a sealed world root and its SHA-256. */
  export interface ISeal {
    file: string;
    sha256: string;
  }

  /** A refusal can retain a record when only the comparison failed. */
  export type IResult = IAutoMovieResult<IOutput, IError, IOutput | null>;

  /** Input for a drawn subject or an encoded video. */
  export interface IInput {
    root: string;
    env: Readonly<Record<string, string | undefined>>;
    request: IAutoMovieCapturePlanRequest;
    out?: string;
    source:
      | { type: "video"; file: string }
      | {
          type: "draw";
          module: string;
          props?: string;
          backend?: AutoMovieHostCaptureBackend;
          timeout?: number;
          supersample?: 1 | 2;
          worldRoot?: IWorldRootQuery;
          resume?: boolean;
        };
    observe?: AutoMovieHostCaptureSession.Observer;
    /** Require this record path before drawing. */
    expectedRecord?: string;
    /** Observe the exact record bytes published by this call. */
    recorded?: (file: string, text: string) => void;
  }

  /** A stable role and the inspection path of the root it names in this take. */
  export interface IWorldRootQuery {
    /** Role compared across takes, such as `hero`. */
    role: string;

    /** Inspection path of the sampled root node; its first name is the entity. */
    path: string;
  }

  /** The command-line part of a retained-frame lookup. */
  export type IRetainedQuery = Omit<
    IReadRetainedFramesProps,
    "root" | "render"
  >;

  /**
   * The command-line review plan: an exact frame rate, a frame range and
   * decisive intervals.
   */
  export type IReviewQuery = AutoMovieRenderCapture.INativeReviewFramePlanProps;

  /** Inputs for launching the production's Chromium instance. */
  export interface ILaunchChromiumProps {
    /** Playwright's `chromium`, loaded from the production. */
    chromium: IAutoMovieHostChromium;

    /** The graphics backend Chromium draws with. */
    backend: AutoMovieHostCaptureBackend;

    /** The environment, read for `CHROME_PATH`. */
    env: Readonly<Record<string, string | undefined>>;
  }

  /** Browser settings selected for a capture backend. */
  export interface IChromiumLaunchPlan {
    /** Switches passed to Chromium. */
    args: string[];

    /** Executable to launch, or absent for Playwright's own build. */
    executablePath?: string;

    /** The backend's name as the record states it. */
    name: string;
  }

  /** Browser and backend description returned after launch. */
  export interface IChromiumLaunch {
    /** The launched Chromium browser. */
    browser: IAutoMovieHostChromium.IBrowser;

    /** Capture backend and Chromium version. */
    backend: string;
  }

  /** Clock and raster facts parsed from FFmpeg's video input log. */
  export interface IVideoProbe {
    /** Absolute index of the first video stream in FFmpeg input zero. */
    streamIndex: number;

    /** Running time in seconds. */
    durationSeconds: number;

    /** Frames per second. */
    fps: number;

    /** Width in pixels. */
    width: number;

    /** Height in pixels. */
    height: number;
  }

  /** Bounded exact lookup of existing pictures in a completed capture. */
  export interface IReadRetainedFramesProps {
    /**
     * Production directory used to resolve the record and installed Render
     * package.
     */
    readonly root: string;

    /** Path to the complete capture record, relative to root or absolute. */
    readonly record: string;

    /**
     * SHA-256 of the expected record bytes, lowercase hexadecimal.
     *
     * @pattern ^[0-9a-f]{64}$
     */
    readonly recordSha256: string;

    /** Recorded subject identity. */
    readonly subject: string;

    /** Exact capture view, such as `film` or `file`. */
    readonly view: string;

    /** Captured pass, such as `beauty`. */
    readonly pass: string;

    /** First native frame, inclusive. */
    readonly fromFrame: number;

    /** End of the requested native range, exclusive. */
    readonly endFrame: number;

    /** Maximum returned rows, 1–256 and 32 by default. */
    readonly limit?: number;

    /** Exact source evidence the caller expects to reopen. */
    readonly source: IRetainedSource;

    /**
     * Render operations that read a drawn record's camera and request. Defaults
     * to the production's installed `@automovie/render`.
     */
    readonly render?: IRetainedRender;
  }

  /** The Render operations a drawn retained lookup reads its record with. */
  export interface IRetainedRender {
    /** Exact projection keys of recorded cameras. */
    readonly AutoMovieRenderInspectionCamera: IRetainedProjectionKeys;

    /** The recorded capture request grammar. */
    readonly AutoMovieRenderCapture: IRetainedRequestGrammar;

    /** The inspection request formatter. */
    readonly AutoMovieRenderInspectionRequest: IRetainedInspectionFormat;
  }

  /** Render's projection key of a recorded camera. */
  export interface IRetainedProjectionKeys {
    /** Null for a missing, invalid or older camera without a projection key. */
    recordedProjectionKey(camera: string | null): string | null;
  }

  /** Render's capture request reader. */
  export interface IRetainedRequestGrammar {
    /** Read a recorded capture request. */
    parsePlanRequest(
      source: IAutoMovieCaptureRequestSource,
    ): IAutoMovieCapturePlanRequest;
  }

  /** Render's inspection request writer. */
  export interface IRetainedInspectionFormat {
    /** Write an inspection request as its non-default keys. */
    formatRequest(
      request: IAutoMovieInspectionRequest,
    ): [key: string, value: string][];
  }

  /** Evidence identity required for a drawn or decoded capture. */
  export type IRetainedSource = IDrawnSource | IVideoSource;

  /** Exact projection expected from a drawn capture. */
  export interface IDrawnSource {
    /** Discriminates a drawn capture. */
    readonly type: "drawn";
    /**
     * Canonical key returned by Render's `projectionKey` for the desired
     * camera.
     */
    readonly projectionKey: string;
  }

  /** Immutable bytes and stream expected from an encoded file. */
  export interface IVideoSource {
    /** Discriminates an encoded video file. */
    readonly type: "video";
    /**
     * SHA-256 of the expected encoded video, lowercase hexadecimal.
     *
     * @pattern ^[0-9a-f]{64}$
     */
    readonly fileSha256: string;
    /** Absolute selected stream index in the input video. */
    readonly streamIndex: number;
  }

  /** Verified evidence or the reason a requested frame could not be opened. */
  export type IRetainedFrame = IAutoMovieResult<
    IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >;

  /** The requested address and its verified picture, when available. */
  export interface IRetainedFrameValue {
    /** Native frame index within the requested source. */
    readonly frame: number;
    /** The authenticated PNG, or null when it could not be verified. */
    readonly picture: IRetainedPicture | null;
  }

  /** Original retained PNG and its checked file identity. */
  export interface IRetainedPicture {
    /** Absolute path of the stored PNG. */
    readonly file: string;
    /** SHA-256 of the bytes returned. */
    readonly fileSha256: string;
    /** PNG bytes from the record, including any stamped labels. */
    readonly bytes: Uint8Array;
    /**
     * Empty for delivery-mode draws or decoded file frames. Otherwise records
     * the request that affected the pixels, with the pass omitted.
     */
    readonly inspection: string;
    /** Exact decoder timestamp when reopening an encoded source. */
    readonly presentation?: IAutoMovieDeliveryContentAudit.ITimestamp;
  }

  /** Missing, ambiguous, or unverifiable picture at a requested address. */
  export type IUnavailableFrame = IAutoMovieResult.IFailure<
    IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >;

  /** The admitted record and bounded native frame lookup results. */
  export interface IRetainedFrames {
    /** Number of native indices requested before the limit. */
    readonly requested: number;
    /** Whether the response limit omitted later indices. */
    readonly truncated: boolean;
    /** Every considered native index in ascending order. */
    readonly frames: readonly IRetainedFrame[];
  }

  /** Capture a production subject or the frames of an encoded video file. */
  export async function capture(props: IInput): Promise<IResult> {
    return captureProduction(props);
  }

  /**
   * Read verified native PNGs from a complete capture.
   *
   * Pin the record digest and check each frame's bytes, view, pass and source
   * identity. Empty inspection identifies a delivery-mode draw. Every result
   * includes its native frame address. A missing or ambiguous frame carries
   * its findings and a null picture. An invalid record or request rejects the
   * lookup.
   */
  export async function readRetainedFrames(
    props: AutoMovieHostCapture.IReadRetainedFramesProps,
  ): Promise<AutoMovieHostCapture.IRetainedFrames> {
    return readCaptureRetainedFrames(props);
  }

  /** Launch headless Chromium for the requested capture backend. */
  export async function launchChromium(
    props: AutoMovieHostCapture.ILaunchChromiumProps,
  ): Promise<AutoMovieHostCapture.IChromiumLaunch> {
    return launchCaptureChromium(props);
  }

  /** Plan Chromium switches and executable for a capture backend. */
  export function planChromiumLaunch(
    backend: AutoMovieHostCaptureBackend,
    env: Readonly<Record<string, string | undefined>>,
  ): AutoMovieHostCapture.IChromiumLaunchPlan {
    return planCaptureChromiumLaunch(backend, env);
  }

  /**
   * Read the first video stream's absolute index, raster and nominal clock from
   * FFmpeg's first-input log. The filter's rational rate wins when available.
   * Actual picture PTS requires the later selected extraction.
   */
  export function readVideoProbe(
    log: string,
  ): AutoMovieHostCapture.IVideoProbe {
    return readCaptureVideoProbe(log);
  }
}
