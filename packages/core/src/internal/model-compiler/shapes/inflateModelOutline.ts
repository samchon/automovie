import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { FILM_REFINEMENT } from "../../film-tolerance/FILM_REFINEMENT";

/** A point beside an outline, and how far along the outline it stands. */
export interface IModelInflatedPoint extends IAutoMovieProfilePoint {
  /** Run over the outline from its first corner to the point's foot, metres. */
  readonly run: number;
}

/**
 * The line a distance outside a convex outline, with round corners.
 *
 * Follows `ClipperOffset::DoRound` of Clipper2 `4be4655`
 * (`CPP/Clipper2Lib/src/clipper.offset.cpp`) with the film's refinement as its
 * arc tolerance.
 *
 * @param outline Corners, counterclockwise.
 * @param distance Positive, metres.
 */
export function inflateModelOutline(
  outline: readonly IAutoMovieProfilePoint[],
  distance: number,
): IModelInflatedPoint[] {
  const count: number = outline.length;
  const error: number = Math.min(distance, FILM_REFINEMENT);
  const step: number = 2 * Math.acos(1 - error / distance);
  const edges = outline.map((a: IAutoMovieProfilePoint, i: number) => {
    const b: IAutoMovieProfilePoint = outline[(i + 1) % count]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    return { x, y, length: Math.hypot(x, y), angle: Math.atan2(-x, y) };
  });
  let run: number = 0;
  return outline.flatMap(
    (corner: IAutoMovieProfilePoint, i: number): IModelInflatedPoint[] => {
      if (i > 0) run += edges[i - 1]!.length;
      const before = edges[(i + count - 1) % count]!;
      const after = edges[i]!;
      const from: number = before.angle;
      const turn: number = Math.atan2(
        Math.max(0, before.x * after.y - before.y * after.x),
        before.x * after.x + before.y * after.y,
      );
      const steps: number = Math.ceil(turn / step);
      return Array.from(
        { length: steps + 1 },
        (_: unknown, k: number): IModelInflatedPoint => {
          const angle: number =
            k === steps ? after.angle : from + (turn * k) / steps;
          return {
            x: corner.x + distance * Math.cos(angle),
            y: corner.y + distance * Math.sin(angle),
            run,
          };
        },
      );
    },
  );
}
