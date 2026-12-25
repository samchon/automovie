import type { IAutoMovieRenderDrawActivity } from "@automovie/render";

import { PROGRESS_INTERVAL_MS } from "../page/PROGRESS_INTERVAL_MS";

/**
 * Print each requested operation of a render, whatever its stage is called.
 *
 * A stage is printed when it is first requested. After that, all repeated
 * stages share one line per `interval` milliseconds of `now`, so an operation
 * per frame or per pass never floods the output. The last frame of a stage is
 * always printed. Acknowledgements print nothing.
 */
export function createRenderProgressObserver(
  write: (text: string) => void,
  now: () => number,
  interval: number = PROGRESS_INTERVAL_MS,
): (activity: IAutoMovieRenderDrawActivity) => void {
  const seen: Set<string> = new Set();
  let next: number = 0;
  return (activity: IAutoMovieRenderDrawActivity): void => {
    if (activity.type !== "requested") return;
    const { stage, frame, frameCount, seconds } = activity;
    const at: number = now();
    const last: boolean =
      frame !== undefined &&
        frameCount !== undefined &&
        frame + 1 === frameCount;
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
