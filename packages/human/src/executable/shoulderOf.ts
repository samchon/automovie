import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISection } from "./ISection";

/**
 * How full a quadrant of a hull is: where the line from its chord's middle (0) to
 * its box's corner (1) leaves the hull. A conic calls this its shoulder.
 */
export function shoulderOf(
  { hull, front, back, lateral, medial }: ISection,
  x: number,
  y: number,
  ahead: 1 | -1,
  side: 1 | -1,
): number {
  const dx: number = (ahead > 0 ? front : back) - x;
  const dy: number = (side > 0 ? lateral : medial) - y;
  let exit: number = 0;
  hull.forEach((a, i) => {
    const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
    const ex: number = b.x - a.x;
    const ey: number = b.y - a.y;
    const turn: number = dx * ey - dy * ex;
    if (turn === 0) return;
    const on: number = ((a.x - x) * dy - (a.y - y) * dx) / turn;
    if (on >= 0 && on <= 1)
      exit = Math.max(exit, ((a.x - x) * ey - (a.y - y) * ex) / turn);
  });
  return 2 * exit - 1;
}
