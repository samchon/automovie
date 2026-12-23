import type { IAutoMovieRenderDrawActivity } from "@automovie/render";

/**
 * Print each requested operation of a render, whatever its stage is called.
 *
 * A stage is printed when it is first requested. After that, all repeated
 * stages share one line per `interval` milliseconds of `now`, so an operation
 * per frame or per pass never floods the output. The last frame of a stage is
 * always printed. Acknowledgements print nothing.
 *
 * The default interval is one second: a person can follow one line a second,
 * and an hour of drawing stays near 3,600 lines.
 */
export function createRenderProgressObserver(
  write: (text: string) => void,
  now: () => number,
  interval: number = 1_000,
): (activity: IAutoMovieRenderDrawActivity) => void {
  const seen: Set<string> = new Set();
  let next: number = 0;
  return (activity: IAutoMovieRenderDrawActivity): void => {
    if (activity.type !== "requested") return;
    const { stage, frame, frameCount, seconds } = activity;
    const at: number = now();
    const last: boolean =
      frame !== undefined && frameCount !== undefined && frame + 1 === frameCount;
    if (seen.has(stage) && !last && at < next) return;
    seen.add(stage);
    next = at + interval;
    const position: string =
      frame === undefined
        ? ""
        : ` ${frame + 1}${frameCount === undefined ? "" : `/${frameCount}`}`;
    write(
      `render: ${stage}${position}${seconds === undefined ? "" : ` at ${seconds} s`}\n`,
    );
  };
}
