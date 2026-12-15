import type { IAutoMovieRenderDrawActivity } from "@automovie/render";

/**
 * Live render progress: a requested frame at most once a second by `now`, in
 * milliseconds, and each requested mount, encode, audit and publish stage.
 * Other activity prints nothing.
 */
export function createRenderProgressObserver(
  write: (text: string) => void,
  now: () => number,
): (activity: IAutoMovieRenderDrawActivity) => void {
  let next: number = 0;
  return (activity: IAutoMovieRenderDrawActivity): void => {
    if (activity.type !== "requested") return;
    if (activity.stage === "draw-frame" && activity.frame !== undefined) {
      const at: number = now();
      if (at < next) return;
      next = at + 1_000;
      write(
        `render: drawing frame ${activity.frame + 1}/${activity.frameCount} at ${activity.seconds} s\n`,
      );
    } else if (
      activity.stage === "mount" ||
      activity.stage === "encode" ||
      activity.stage === "audit" ||
      activity.stage === "publish"
    )
      write(`render: ${activity.stage}\n`);
  };
}
