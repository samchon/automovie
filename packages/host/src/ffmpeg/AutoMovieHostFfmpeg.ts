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
    output?: AutoMovieHostFfmpeg.IOutput,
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

  /** Execute an encoder or decoder with optional streaming output. */
  export type IRun = (
    binary: string,
    args: readonly string[],
    accept?: (code: number | null) => boolean,
    output?: IOutput,
  ) => Promise<string>;

  /** Optional consumers for a decoder that produces binary and text evidence. */
  export interface IOutput {
    /** Receives each binary chunk written to FFmpeg's standard output. */
    stdout?: (chunk: Buffer) => void;
    /** Receives each UTF-8 text chunk written to FFmpeg's standard error. */
    stderr?: (chunk: string) => void;
  }
}
