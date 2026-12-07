import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

/** Include a window's end only when it reaches the film end. */
export function prepareHumanAuditWindowHold(
  motion: IAutoMovieMotionHumanAuditMotion,
  window: IAutoMovieMotionHumanAuditMotion.IWindow,
): (t: number) => boolean {
  const { start, end }: IAutoMovieMotionHumanAuditMotion.IWindow = window;
  return end >= motion.end
    ? (t: number): boolean => start <= t
    : (t: number): boolean => start <= t && t < end;
}
