import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { outlineCentroid } from "../../planar-outline/outlineCentroid";
import { type IModelInflatedPoint, inflateModelOutline } from "./inflateModelOutline";

/** The way once round an outline from where a direction leaves it. */
export interface IModelDrapeRoute {
  /** Its points a distance outside the outline, with their run over it. */
  readonly points: readonly IModelInflatedPoint[];

  /** Whether it runs counterclockwise. */
  readonly counterclockwise: boolean;
}

/**
 * The way once round a convex outline a distance outside it.
 *
 * It starts where the ray from the outline's centroid along `out` meets
 * {@link inflateModelOutline}, and runs the way that turns `out` to `toward`.
 *
 * @param outline Corners, counterclockwise.
 * @param distance Positive, metres.
 * @throws {Error} If the two directions name no side.
 */
export function routeModelDrape(
  outline: readonly IAutoMovieProfilePoint[],
  distance: number,
  out: IAutoMovieProfilePoint,
  toward: IAutoMovieProfilePoint,
): IModelDrapeRoute {
  const turn: number = out.x * toward.y - out.y * toward.x;
  if (!(Math.abs(turn) > 0))
    throw new Error("the side it runs down is along the way it starts out");
  const centre: IAutoMovieProfilePoint = outlineCentroid(outline);
  const loop: IModelInflatedPoint[] = inflateModelOutline(outline, distance);
  const last: IAutoMovieProfilePoint = outline.at(-1)!;
  const round: number =
    loop.at(-1)!.run +
    Math.hypot(outline[0]!.x - last.x, outline[0]!.y - last.y);
  const side = ({ x, y }: IAutoMovieProfilePoint): number =>
    out.x * (y - centre.y) - out.y * (x - centre.x);
  const ahead: number = loop.findIndex(
    (point: IModelInflatedPoint, i: number): boolean =>
      side(point) > 0 && side(loop.at(i - 1)!) <= 0,
  );
  const before: IModelInflatedPoint = loop.at(ahead - 1)!;
  const after: IModelInflatedPoint = loop[ahead]!;
  const share: number = side(before) / (side(before) - side(after));
  const left: number = before.run - (ahead === 0 ? round : 0);
  const run: number = left + (after.run - left) * share;
  const start: IAutoMovieProfilePoint = {
    x: before.x + (after.x - before.x) * share,
    y: before.y + (after.y - before.y) * share,
  };
  const points: IModelInflatedPoint[] = [
    { ...start, run: 0 },
    ...loop.slice(ahead).map((point) => ({ ...point, run: point.run - run })),
    ...loop
      .slice(0, ahead)
      .map((point) => ({ ...point, run: point.run + round - run })),
    { ...start, run: round },
  ];
  return turn > 0
    ? { points, counterclockwise: true }
    : {
        points: points
          .map((point) => ({ ...point, run: round - point.run }))
          .reverse(),
        counterclockwise: false,
      };
}
