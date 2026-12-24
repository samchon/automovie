import { resolveFfmpeg } from "../internal/ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";

/** Operations for finding and running a production's FFmpeg binary. */
export class AutoMovieHostFfmpeg {
  /** Resolve FFmpeg from the environment or the production's ffmpeg-static. */
  public static resolve(props: AutoMovieHostFfmpeg.ISources): string {
    return resolveFfmpeg(props);
  }

  /** Run FFmpeg and return its captured error output. */
  public static run(
    binary: string,
    args: readonly string[],
    accept: ((code: number | null) => boolean) | undefined = undefined,
    output?: AutoMovieHostFfmpeg.IStreams,
  ): Promise<string> {
    return runFfmpeg(binary, args, accept, output);
  }
}

/** Types shared by the FFmpeg operations. */
export namespace AutoMovieHostFfmpeg {
  /** Sources in the production that can supply a binary. */
  export interface ISources {
    env: Readonly<Record<string, string | undefined>>;
    load: (id: "ffmpeg-static") => string | null;
  }

  /**
   * Execute an encoder or decoder, optionally streaming its input and output.
   *
   * A render gives its encoder and its reference decoder every frame through
   * `stdin`, so a runner of the caller's own must feed that input to the
   * process. It resolves with the error output, or its last part when `stderr`
   * received it.
   */
  export type IRun = (
    binary: string,
    args: readonly string[],
    accept?: (code: number | null) => boolean,
    output?: IStreams,
  ) => Promise<string>;

  /** The streamed input, the output consumers and the stop of one process. */
  export interface IStreams extends IOutput {
    /**
     * The bytes for FFmpeg's standard input, which closes at their end. Each
     * chunk is lent until the next one is asked for: ask only once the process
     * has taken it.
     */
    stdin?: AsyncIterable<Uint8Array>;
    /** Ends the process and rejects the run when aborted. */
    signal?: AbortSignal;
  }

  /** Optional consumers for a decoder that produces binary and text evidence. */
  export interface IOutput {
    /** Receives each binary chunk written to FFmpeg's standard output. */
    stdout?: (chunk: Buffer) => void;
    /** Receives each UTF-8 text chunk written to FFmpeg's standard error. */
    stderr?: (chunk: string) => void;
  }
}
