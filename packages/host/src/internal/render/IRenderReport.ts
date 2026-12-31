import type {
  IAutoMovieCompilerFinding,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryDecodeError,
  IAutoMovieDrawnVideoResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawActivity } from "@automovie/render";

import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import type { IOpenRenderCheckpointResult } from "./IOpenRenderCheckpointResult";

/**
 * Scene and encoded evidence from a single release attempt on the output
 * directory.
 */
export interface IRenderReport {
  /** The number of this form, `RENDER_REPORT_FORMAT` when written. */
  format: number;

  /**
   * The rendered subject's name.
   */
  subject: string | null;

  /**
   * The production's source revision, as `readRevisionImplementation` reads it.
   */
  revision: string;

  /**
   * The draw session's backend.
   */
  backend: string;

  /**
   * `published` when the film beside the report is this attempt's, with or
   * without `findings`, and `failed` when a phase threw. `blocked` stands only
   * in a report of a version whose audits kept a film from being published.
   */
  status: "published" | "blocked" | "failed";

  /** The requests and acknowledgments observed by the host. */
  progress: IRenderReport.IProgress;

  /** Verified saved source frames visited during this attempt. */
  checkpoint?: IOpenRenderCheckpointResult["receipt"];

  /**
   * The name this delivery's film has beside the report. After a failed attempt
   * it holds the last published film, if there is one.
   */
  output: string;

  /**
   * The file this attempt published beside the report; null unless published.
   */
  video: string | null;

  /**
   * Present for a transparent render: its file is a layer with straight alpha
   * and has no audio track, because the film it is composited into
   * keeps the soundtrack.
   */
  layer?: IRenderReport.ILayer;

  /**
   * The FFmpeg arguments of the encode; empty until drawing finished.
   */
  args: readonly string[];

  /**
   * Each drawn frame's index, film second and pixel hash.
   */
  frames: Pick<
    IAutoMovieDrawnVideoResult["frames"][number],
    "index" | "seconds" | "hash"
  >[];

  /**
   * Available scene inspection, including incomplete coverage on draw failure.
   */
  diagnostics: IAutoMovieDrawnVideoResult["diagnostics"] | null;

  /** Ordered findings that accompanied the retained production clock. */
  scheduleFindings?: readonly IAutoMovieCompilerFinding[];

  /**
   * The soundtrack mixed from the subject's sound list: its digest, each line's
   * PCM digest and the master's measurements.
   */
  sound: IAutoMovieDrawnVideoResult["sound"] | null;

  /**
   * The film's cut, one row per sequence entry with the output frames it is
   * live in; absent when the subject supplied no cut. It describes the
   * film beside this report only when `status` is `published` and
   * `source.sha256` is that file's digest.
   */
  cut?: IAutoMovieDrawnVideoResult["cut"];

  /**
   * The content audit of the decoded file against the drawn frames and the
   * encoded soundtrack; null until the audit ran.
   */
  delivery: IAutoMovieDeliveryContentAudit.IResult | null;

  /**
   * How the encoded file differs from its video and audio profiles; empty when
   * it conforms, null when not checked.
   */
  profile: IDeliveryProfileFinding[] | null;

  /**
   * What the audits found in the film, each with its place where it has one.
   * The film is published with them. Absent in a report from before the field.
   */
  findings?: readonly string[];

  /**
   * The staged encoded file and its SHA-256; null until the audit ran.
   */
  source: IAutoMovieDeliveryContentAudit.ISource | null;

  /**
   * The phase that failed and its message; absent when published.
   */
  failure?: IRenderReport.IFailure;
}

export namespace IRenderReport {
  /** The background and sound of a transparent layer. */
  export interface ILayer {
    background: "transparent";
    audio: "none";
  }

  /** The phase that ended an attempt and why. */
  export interface IFailure {
    phase: string;
    message: string;

    /** The kept log of the FFmpeg run that failed, whole or its last part. */
    log?: string;
    findings?: readonly (
      | IAutoMovieVideoEncodingError
      | IAutoMovieDeliveryDecodeError
    )[];
  }

  /** The host's requests and acknowledgments. */
  export interface IProgress {
    /**
     * The oldest request still waiting for its acknowledgment, which a stopped
     * attempt waited for; the latest request once none waits.
     */
    requested: IAutoMovieRenderDrawActivity.IRequested | null;

    /** The latest acknowledgment. */
    acknowledged: IAutoMovieRenderDrawActivity.IAcknowledged | null;

    /** Total native output frames, once the plan names them. */
    frameCount: number | null;

    /** Milliseconds from the start of the attempt to its report. */
    elapsedMilliseconds: number;
  }
}
