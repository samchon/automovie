import type { IAutoMovieStagedMotion } from "@automovie/interface";

/**
 * Identify the paths that could have left marks before this play. The current
 * motion digest deliberately omits them. At a frame follow only the requested
 * body, stopping where it began anew.
 */
export function playedHistory(
  motion: IAutoMovieStagedMotion,
  body?: number,
): readonly (readonly [string, number, number | readonly number[]])[] {
  const path: [string, number, number | readonly number[]][] = [];
  while (motion.history) {
    const cut: IAutoMovieStagedMotion.IHistory = motion.history;
    if (body !== undefined) {
      body = cut.bodies[body] ?? -1;
      if (body < 0) break;
    }
    motion = cut.motion;
    path.push([motion.digest, cut.second, body ?? cut.bodies]);
  }
  return path;
}
