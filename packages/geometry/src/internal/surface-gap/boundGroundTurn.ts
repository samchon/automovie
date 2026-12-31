import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { addScaled } from "../vectors/vector3/addScaled";
import { angleBetween } from "../vectors/vector3/angleBetween";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceVisit } from "./ISurfaceVisit";
import type { ISurfaceWay } from "./ISurfaceWay";
import type { ISurfaceWayPart } from "./ISurfaceWayPart";
import { belowTriangles } from "./belowTriangles";
import { doubtOfCarriers } from "./doubtOfCarriers";
import { facingOfTriangle } from "./facingOfTriangle";
import { farthestOnCarrier } from "./farthestOnCarrier";
import { holdsCorners } from "./holdsCorners";
import { insideTriangles } from "./insideTriangles";
import { leanOfCarrier } from "./leanOfCarrier";
import { listSurfaceCarriers } from "./listSurfaceCarriers";
import { nearestOnCarrier } from "./nearestOnCarrier";
import { prepareGridLean } from "./prepareGridLean";
import { spanBelow } from "./spanBelow";
import { squareOfCarrier } from "./squareOfCarrier";
import { walkWayTriangles } from "./walkWayTriangles";

/** Room for the roundings of a few sums and products. */
const ROOM: number = 8 * Number.EPSILON;

/**
 * Bound how far the nearest normal of a ground differs from that of its triangles at the begin of a way.
 *
 * The ground lies up to `s` above or below its triangles, and the place up to `h` beside the way. Let `D` be
 * the distance of the triangles from the way at one share and `k = s + h`. The nearest place of the ground is
 * then no farther than `D + k`, and the place of the triangles over or below it no farther than `D + 2 k`. So
 * only triangles within that count, whatever is the nearest among them. Each of three bounds holds.
 *
 * - The vector `w` to the nearest place of a triangle has at most the length of any other one to it along
 *   `w`. So the normal of the ground is off `w` by an angle whose cosine is at least `(D - k) / (D + k)`.
 * - Where all corners of a triangle are at least `d` below the way along the normal of the begin, the cosine
 *   to that normal is at least `(d - k) / (D + k)`, as long as `d` is above `k`.
 * - The nearest normal of a height over the plan lies in the hull of the normals of the pieces that meet
 *   there, with those of the walls on a rim. Each piece differs from its triangle by a known angle. A cap
 *   narrower than a half sphere holds the hull when it holds them. That needs a solid with one outer side,
 *   and a rule whose climb is known all over each triangle.
 *
 * For each triangle the lesser of the first two counts. The third counts for all of them together.
 *
 * @param floor Height to which the walls go down.
 * @param visits What is the nearest along the whole way.
 * @param begin The feature from whose normal the angle is taken.
 * @returns Radians, or `null` where the ground can be so near that it has no known normal.
 */
export function boundGroundTurn(
  body: ISurfaceGapBody,
  floor: number,
  way: ISurfaceWay,
  visits: readonly ISurfaceVisit[],
  begin: ISurfaceCarrier,
): number | null {
  const { begin: { x, y, z }, step, unit } = way;
  const straight: ISurfaceWay = { ...way, beside: 0 };
  const up: IAutoMovieVector3 = scale(begin.start, 1 / length(begin.start));
  const beside: number = ((way.beside + body.spread) / unit) * (1 + ROOM);
  const leanOf = body.grid && prepareGridLean(
    body.grid,
    Math.max(...[0, 2, 3, 5].map((k) => Math.abs(body.nodes[k]!))),
  );
  /** Side of the triangles on which the whole way lies: 1 outside, -1 inside. */
  const side: number = leanOf &&
    (body.holds === "ground" ? belowTriangles(body, x, y, z) : insideTriangles(body, x, y, z)) ? -1 : 1;

  let turn: number = 0;
  for (const { one: current, from, to, isSure } of visits) {
    if (!isSure) continue;
    const slack: number = beside + 4 * current.error;
    const least: number = nearestOnCarrier(current, from, to);
    if (least <= slack) return null;
    const most: number = farthestOnCarrier(current, from, to);
    const tilt: number = 2 * asinBinary64(Math.sqrt(slack / (least + slack))) + ROOM;
    const asked: ISurfaceWayPart = { first: from, last: to, reach: (most + 2 * slack) * unit * (1 + ROOM) };
    let [byDistance, byClimb]: [number, number] = [0, leanOf ? 0 : Infinity];
    walkWayTriangles(body, floor, way, asked, (corners) => {
      const apart: number | null = leanOfTriangle(corners);
      if (apart === null) return;
      byDistance = Math.max(byDistance, Math.min(apart + tilt, leanBelow(corners)));
      if (!leanOf || byClimb === Infinity) return;
      const facing: IAutoMovieVector3 | null = facingOfTriangle(corners);
      byClimb = facing === null
        ? Infinity
        : Math.max(byClimb, angleBetween(up, scale(facing, side)) + leanOf(corners, facing) + ROOM);
    });
    turn = Math.max(turn, byClimb < Math.PI / 2 ? Math.min(byDistance, byClimb) : byDistance);

    /** The angle to the nearest vectors of a triangle where it is near enough, or `null` where it is nowhere. */
    function leanOfTriangle(corners: readonly number[]): number | null {
      const carriers: readonly ISurfaceCarrier[] = listSurfaceCarriers(corners, straight);
      let apart: number | null = null;
      for (const one of carriers) {
        if (length(one.start) - length(one.along) - 4 * one.error > most + 2 * slack) continue;
        const [low, high] = [Math.max(from, one.from), Math.min(to, one.to)];
        if (low > high) continue;
        const [a, b] = [squareOfCarrier(one), squareOfCarrier(current)];
        const room: number = 4 * slack * (most + slack) + doubtOfCarriers(one, current);
        const near = spanBelow(a[0] - b[0], a[1] - b[1], a[2] - b[2] - room, low, high);
        if (near === null) continue;
        apart ??= 0;
        // An edge or a corner is not the nearest place of a triangle while a face or an edge of it with that corner is.
        const covers: readonly ISurfaceCarrier[] = carriers.filter(
          (other) => other.corners.length > one.corners.length && holdsCorners(other.corners, one.corners),
        );
        for (const [first, last] of partsBeside(near, covers))
          apart = Math.max(apart, leanOfCarrier(one, begin, first, last, 0));
      }
      return apart;
    }

    /** The angle to the normal of the begin that follows from how far a whole triangle lies below the way along it. */
    function leanBelow(corners: readonly number[]): number {
      let deep: number = Infinity;
      let size: number = 0;
      for (const share of [from, to])
        for (let at: number = 0; at < 9; at += 3) {
          const away: IAutoMovieVector3 = addScaled(
            { x: x - corners[at]!, y: y - corners[at + 1]!, z: z - corners[at + 2]! }, step, share,
          );
          deep = Math.min(deep, dot(up, away));
          size = Math.max(size, length(away) + length(way.begin));
        }
      const ahead: number = (deep - 2 * ROOM * size) / unit - slack;
      // Below 0 the greatest distance would bound the cosine from the wrong side.
      if (ahead <= 0) return Math.PI;
      return 2 * asinBinary64(Math.sqrt(Math.max(0, (1 - ahead / (most + slack)) / 2))) + ROOM;
    }
  }
  return turn < Math.PI ? turn : null;
}

/** Cut the shares at which others hold out of a span. */
function partsBeside(
  span: readonly [number, number],
  covers: readonly ISurfaceCarrier[],
): readonly (readonly [number, number])[] {
  let parts: readonly (readonly [number, number])[] = [span];
  for (const { from, to } of covers)
    if (from <= to)
      parts = parts.flatMap(([first, last]): readonly (readonly [number, number])[] =>
        to < first || from > last
          ? [[first, last]]
          : [...(from > first ? [[first, from] as const] : []), ...(to < last ? [[to, last] as const] : [])]);
  return parts;
}
