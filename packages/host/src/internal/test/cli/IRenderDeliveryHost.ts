import type { AutoMovieHostFfmpeg } from "../../../ffmpeg/AutoMovieHostFfmpeg";
import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieVideoEncodingError,
  IAutoMovieResult,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";
import type { AutoMovieHostRender } from "../../../render/AutoMovieHostRender";

/** Inputs, observable state and independent probes for a delivery attempt. */
export interface IRenderDeliveryHost {
  state: IRenderDeliveryHostState;
  input: AutoMovieHostRender.IRenderVideoInput;
  run: AutoMovieHostFfmpeg.IRun;
  video: string;
  report: string;
  reservation: string;
  render(): Promise<
    IAutoMovieResult<
      AutoMovieHostRender.IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      AutoMovieHostRender.IRenderFailureOutput | null
    >
  >;
  readReport(): Promise<any>;
  found(): Promise<string>;
  rejected(): Promise<string>;
  silent(fullRange?: boolean, aspect?: readonly [number, number]): Buffer;
  soundtrack(segment: number): Buffer;
  picture(
    fullRange?: boolean,
    aspect?: readonly [number, number],
  ): {
    timescale: number;
    frames: number;
    delta: number;
    movieDuration: number;
    width: number;
    height: number;
    colour: {
      primaries: number;
      transfer: number;
      matrix: number;
      fullRange: boolean;
    };
    aspect?: readonly [number, number];
  };
  sha256(bytes: string | Buffer): string;
}
/** The fields that steer the fixture host's next attempt. */
interface IRenderDeliveryHostState {
  /** The subject's declared delivery intent; absent, a generic render. */
  intent: IAutoMovieDeliveryContentAudit.IIntent | undefined;
  /** The subject's playback cut; absent, none. */
  schedule: IAutoMovieCompilerFilm.ISchedule | undefined;
  scheduleFindings?: readonly IAutoMovieCompilerFinding[];
  /** Whether each frame carries a confirmed scene fault at 0.25 s. */
  sceneError: boolean;
  /** Explicit measured findings at 0.25 s for this attempt. */
  sceneFindings:
    | readonly IAutoMovieInspectionDiagnostics.IFinding[]
    | undefined;
  /** Whether the decoder's video log lists an audio stream. */
  includeAudio: boolean;
  /** The first silent sample of every sound track. */
  soundSamples: number;
  /** How many soundtracks were decoded as the encoder read them. */
  sourcesDecoded: number;
  /** Whether the encoder refuses its input. */
  refuseEncode: boolean;
  /** The bytes the encoder writes as the candidate. */
  encoded: string | Buffer;
  /** How many frames the encoder takes before it fails, if it fails early. */
  encoderEndsAfter: number | undefined;
  /** The byte count each process took from its input, in the order they ended. */
  streamed: number[];
  /** The candidate paths the encoder wrote, in order. */
  candidates: string[];
  /** The soundtrack path the encoder was last handed, if any. */
  soundtrack: string | undefined;
  /** How many draw sessions have closed. */
  sessionsClosed: number;
}
