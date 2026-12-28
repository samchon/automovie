import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";

/**
 * Let one signal stop every FFmpeg process that a runner starts, beside the
 * signal that a single run brings.
 */
export function stopFfmpegOnAbort(
  run: AutoMovieHostFfmpeg.IRun,
  signal: AbortSignal | undefined,
): AutoMovieHostFfmpeg.IRun {
  if (signal === undefined) return run;
  return (
    binary: string,
    args: readonly string[],
    accept?: (code: number | null) => boolean,
    output?: AutoMovieHostFfmpeg.IStreams,
  ): Promise<string> =>
    run(binary, args, accept, {
      ...output,
      signal:
        output?.signal === undefined
          ? signal
          : AbortSignal.any([signal, output.signal]),
    });
}
