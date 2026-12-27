import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector2,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { extrusionRings } from "../model-form/extrusionRings";
import { outlinePoints } from "../model-form/outlinePoints";
import { roundSegments } from "../model-form/roundSegments";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import type { ISectionLoop } from "./ISectionLoop";
import { loopsMesh } from "./loopsMesh";

/** The outline and the holes of an extrusion with its edge worked. */
export function finishEdge(
  { stations, round }: IAutoMovieModelDrawingFinish.IEdge,
  ruler: IFinishRuler,
  { shape, middle }: IFinishCell,
): IAutoMovieMesh {
  if (shape?.type !== "extrusion" || shape.depth === undefined)
    throw new RangeError("Only a whole extrusion with a depth has an edge of its own.");
  if (stations.length < 2)
    throw new RangeError("A worked edge needs two stations.");
  const { outer, holes = [] } = extrusionRings(shape);
  const drawn = (
    ring: Parameters<typeof outlinePoints>[0],
  ): IAutoMovieVector2[] => {
    const points = outlinePoints(ring).map(({ x, y }) => ({
      x: x - middle.x,
      y: y - middle.y,
    }));
    return measurePlanarArea(points) < 0 ? points.reverse() : points;
  };
  const outline: readonly ICorner[] = cornersOf(drawn(outer));
  const steps: number = round === undefined
    ? 0
    : roundSegments(round * ruler.unit, 90);
  const rows: ISectionLoop.IRow[] = stations.map(([at, inset]) => {
    const distance: number = inset * ruler.unit;
    return {
      at: ruler.along(at, "z"),
      ring: outline.flatMap((corner): IAutoMovieVector2[] =>
        round === undefined
          ? [moved(corner, distance)]
          : turned(corner, distance, round * ruler.unit, steps),
      ),
    };
  });
  const [low, high] = [rows[0]!.at, rows.at(-1)!.at];
  return loopsMesh(
    "z",
    { rows },
    holes.map((hole): ISectionLoop => {
      const ring = drawn(hole);
      return {
        rows: [
          { at: low, ring },
          { at: high, ring },
        ],
      };
    }),
  );
}

/** A corner with the ways in from its two sides. */
interface ICorner {
  readonly point: IAutoMovieVector2;
  readonly before: IAutoMovieVector2;
  readonly after: IAutoMovieVector2;
}

function cornersOf(ring: readonly IAutoMovieVector2[]): ICorner[] {
  // A point that stands twice has no side of its own.
  const points = ring.filter(({ x, y }, k) => {
    const next = ring[(k + 1) % ring.length]!;
    return x !== next.x || y !== next.y;
  });
  const inward = points.map(({ x, y }, k): IAutoMovieVector2 => {
    const next = points[(k + 1) % points.length]!;
    const [u, v] = [next.x - x, next.y - y];
    const length: number = Math.sqrt(u * u + v * v);
    return { x: -v / length, y: u / length };
  });
  return points.map((point, k) => ({
    point,
    before: inward[(k + points.length - 1) % points.length]!,
    after: inward[k]!,
  }));
}

/** Where the two sides of a corner meet when both have moved in. */
function moved(
  { point, before, after }: ICorner,
  distance: number,
): IAutoMovieVector2 {
  const lean: number = distance / (1 + before.x * after.x + before.y * after.y);
  return {
    x: point.x + lean * (before.x + after.x),
    y: point.y + lean * (before.y + after.y),
  };
}

/** The corner with a circle in its place that touches both sides and moves in with them. */
function turned(
  corner: ICorner,
  distance: number,
  round: number,
  steps: number,
): IAutoMovieVector2[] {
  const { before, after } = corner;
  const cross: number = before.x * after.y - before.y * after.x;
  // The circle of a corner that points inward lies outside, and grows on the way in.
  const side: number = cross < 0 ? -1 : 1;
  const radius: number = Math.max(0, round - side * distance);
  const centre: IAutoMovieVector2 = moved(corner, distance + side * radius);
  const angle: number = atan2Binary64(
    cross,
    before.x * after.x + before.y * after.y,
  );
  return Array.from({ length: steps + 1 }, (_, k): IAutoMovieVector2 => {
    const share: number = (k / steps) * angle;
    const [c, s] = [cosBinary64(share), sinBinary64(share)];
    return {
      x: centre.x - side * radius * (c * before.x - s * before.y),
      y: centre.y - side * radius * (s * before.x + c * before.y),
    };
  });
}
