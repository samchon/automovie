import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Keep the union in place. Isolated instants can lead, but cannot be written. */
export function uniteRollingWindows(windows: IAutoMovieMotionInterval[], closed: boolean): void {
  let ordered = true;
  for (let index = 0; index < windows.length; ++index) {
    const { start, end } = windows[index]!;
    if (index && windows[index - 1]!.start > start) ordered = false;
    windows[index] = { start, end };
  }
  if (!ordered) windows.sort((a, b) => a.start - b.start);
  let length = 0;
  for (const current of windows) {
    if (current.start > current.end || (!closed && current.start === current.end)) continue;
    const last = windows[length - 1];
    if (!last || last.end < current.start || (!closed && last.end === current.start))
      windows[length++] = current;
    else if (last.end < current.end)
      windows[length - 1] = { start: last.start, end: current.end };
  }
  windows.length = length;
}
