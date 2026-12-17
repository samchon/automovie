import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { outlineCentroid } from "../../planar-outline/outlineCentroid";
import { prepareNearestOnSegment } from "../../planar-polygon-edges/prepareNearestOnSegment";
import { clipConvexInterval } from "../../segment-geometry/clipConvexInterval";

/** The way of a taut line round an outline. */
export interface IModelStrapRoute {
  /** Its corners, from the first end to the last. */
  readonly points: readonly IAutoMovieProfilePoint[];

  /** The number of the corner where it last touches, or `null` if none. */
  readonly last: number | null;
}

/**
 * The shortest line between two ends that passes a convex outline on one side.
 *
 * As in `WrapEllipsoid::wrapLine` of OpenSim `7e60ab548b`
 * (`OpenSim/Simulation/Wrap/WrapEllipsoid.cpp`), it runs straight to the point
 * where it is tangent, follows the section and leaves it at the other tangent.
 * The side follows `wrap_circle` of MuJoCo `da8449a12f`
 * (`src/engine/engine_util_misc.c`): the line winds about the centre as the
 * corner from one end over the side to the other does. It is straight where the
 * straight line winds the same and clears the outline.
 *
 * Both sources leave out an end inside the body. The declaration puts such an end
 * on the outline, at the point `closest_point` of trimesh `b185452cfb`
 * (`trimesh/proximity.py`) would return.
 *
 * @param outline Corners, counterclockwise.
 * @param side A direction from the outline's centre.
 * @throws {Error} If the side is no direction.
 */
export function routeModelStrap(
  outline: readonly IAutoMovieProfilePoint[],
  from: IAutoMovieProfilePoint,
  to: IAutoMovieProfilePoint,
  side: IAutoMovieProfilePoint,
): IModelStrapRoute {
  if (!(Math.hypot(side.x, side.y) > 0))
    throw new Error("the side it passes on is square to its plane");
  const start = enter(outline, from);
  const finish = enter(start.outline, to);
  const centre: IAutoMovieProfilePoint = outlineCentroid(outline);
  const about = ({ x, y }: IAutoMovieProfilePoint): IAutoMovieProfilePoint => ({
    x: x - centre.x,
    y: y - centre.y,
  });
  const a: IAutoMovieProfilePoint = about(start.point);
  const b: IAutoMovieProfilePoint = about(finish.point);
  const turn: number = wind(a, side) + wind(side, b);
  const route: IModelStrapRoute =
    turn > 0
      ? wrap(finish.outline.map(about), a, b, turn)
      : mirrored(wrap(mirror(finish.outline.map(about)), flip(a), flip(b), -turn));
  return {
    points: route.points.map(({ x, y }): IAutoMovieProfilePoint => ({
      x: x + centre.x,
      y: y + centre.y,
    })),
    last: route.last,
  };
}

/** Wraps counterclockwise about the origin, turning by `turn` in all. */
function wrap(
  outline: readonly IAutoMovieProfilePoint[],
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
  turn: number,
): IModelStrapRoute {
  // Windings about one centre differ by whole turns.
  if (Math.abs(turn - wind(a, b)) < Math.PI && clears(outline, a, b))
    return { points: [a, b], last: null };
  const first: number = tangent(outline, a, 1);
  const last: number = tangent(outline, b, -1);
  const on: IAutoMovieProfilePoint = outline[first]!;
  const off: IAutoMovieProfilePoint = outline[last]!;
  const touched: IAutoMovieProfilePoint[] = Array.from(
    { length: ((last - first + outline.length) % outline.length) + 1 },
    (_: unknown, i: number) => outline[(first + i) % outline.length]!,
  );
  const before: boolean = on.x !== a.x || on.y !== a.y;
  return {
    points: [
      ...(before ? [a] : []),
      ...touched,
      ...(off.x !== b.x || off.y !== b.y ? [b] : []),
    ],
    last: touched.length - 1 + (before ? 1 : 0),
  };
}

/** Whether a segment keeps out of a counterclockwise outline's inside. */
function clears(
  outline: readonly IAutoMovieProfilePoint[],
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
): boolean {
  const sides = outline.map((from: IAutoMovieProfilePoint, i: number) => {
    const to: IAutoMovieProfilePoint = outline[(i + 1) % outline.length]!;
    return ({ x, y }: IAutoMovieProfilePoint): number =>
      (to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x);
  });
  const kept: [number, number] | undefined = clipConvexInterval(sides, a, b);
  if (kept === undefined) return true;
  const share: number = (kept[0] + kept[1]) / 2;
  const middle: IAutoMovieProfilePoint = {
    x: a.x + (b.x - a.x) * share,
    y: a.y + (b.y - a.y) * share,
  };
  return !sides.every((side): boolean => side(middle) > 0);
}

/**
 * The corner a line from an outside point touches, with the outline on its left
 * (`1`) or on its right (`-1`); the point's own corner when it is one.
 */
function tangent(
  outline: readonly IAutoMovieProfilePoint[],
  { x, y }: IAutoMovieProfilePoint,
  left: 1 | -1,
): number {
  const own: number = outline.findIndex(
    (point): boolean => point.x === x && point.y === y,
  );
  if (own >= 0) return own;
  let best: number = 0;
  outline.forEach((point: IAutoMovieProfilePoint, i: number): void => {
    const held: IAutoMovieProfilePoint = outline[best]!;
    const turn: number =
      (held.x - x) * (point.y - y) - (held.y - y) * (point.x - x);
    if (left * turn < 0) best = i;
  });
  return best;
}

/** Signed turn from one direction to another, radians, in `(-pi, pi]`. */
function wind(p: IAutoMovieProfilePoint, q: IAutoMovieProfilePoint): number {
  return Math.atan2(p.x * q.y - p.y * q.x, p.x * q.x + p.y * q.y);
}

/** An end outside the outline, or the corner put at its nearest point. */
function enter(
  outline: readonly IAutoMovieProfilePoint[],
  point: IAutoMovieProfilePoint,
): {
  readonly point: IAutoMovieProfilePoint;
  readonly outline: readonly IAutoMovieProfilePoint[];
} {
  let least: number = Infinity;
  let edge: number = 0;
  let nearest: IAutoMovieProfilePoint = point;
  for (let i: number = 0; i < outline.length; ++i) {
    const a: IAutoMovieProfilePoint = outline[i]!;
    const b: IAutoMovieProfilePoint = outline[(i + 1) % outline.length]!;
    if ((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) < 0)
      return { point, outline };
    const found = prepareNearestOnSegment(a, b)(point);
    if (found.distance < least) {
      least = found.distance;
      edge = i;
      nearest = found.nearest;
    }
  }
  const same: IAutoMovieProfilePoint | undefined = outline.find(
    ({ x, y }): boolean => x === nearest.x && y === nearest.y,
  );
  return same !== undefined
    ? { point: same, outline }
    : {
        point: nearest,
        outline: [
          ...outline.slice(0, edge + 1),
          nearest,
          ...outline.slice(edge + 1),
        ],
      };
}

function flip({ x, y }: IAutoMovieProfilePoint): IAutoMovieProfilePoint {
  return { x, y: -y };
}

/** An outline seen from behind, counterclockwise again. */
function mirror(
  outline: readonly IAutoMovieProfilePoint[],
): IAutoMovieProfilePoint[] {
  return outline.map(flip).reverse();
}

function mirrored(route: IModelStrapRoute): IModelStrapRoute {
  return { points: route.points.map(flip), last: route.last };
}
