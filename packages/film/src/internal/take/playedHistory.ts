import type { IAutoMovieStagedMotion } from "@automovie/interface";

/**
 * Identify the paths that could have left marks before this play. The current
 * motion digest deliberately omits them. At a frame follow only the requested
 * body, stopping where it began anew.
 */
export function playedHistory(
  motion: IAutoMovieStagedMotion,
  body?: number,
): readonly HistoryStep[] {
  const path: HistoryStep[] = [];
  while (motion.history) {
    const cut: IAutoMovieStagedMotion.IHistory = motion.history;
    if (body !== undefined) {
      body = cut.bodies[body] ?? -1;
      if (body < 0) return path;
    }
    motion = cut.motion;
    path.push([motion.digest, cut.second, body ?? cut.bodies]);
  }
  // The archive preserves correspondence even when the preceding motion is unavailable.
  const carried = motion.carried;
  if (carried) {
    if (body === undefined) path.push({ missing: carried });
    else {
      const previous: number = carried[body] ?? -1;
      if (previous >= 0) path.push({ missing: previous });
    }
  }
  return path;
}

type HistoryStep =
  | readonly [string, number, number | readonly number[]]
  | { readonly missing: number | readonly number[] };
