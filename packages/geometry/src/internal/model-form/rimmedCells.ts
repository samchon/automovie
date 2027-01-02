import type {
  IAutoMovieModelEdge,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { edgeRows } from "./edgeRows";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { prismCell } from "./prismCell";

/**
 * The convex cells of an extrusion about `z = 0` whose ends round off toward its outline and its
 * holes, or null where a side or the room between two sides is too small for that.
 *
 * One cell stands along each side, from the outline to a line one radius within, and neighbours
 * meet where they are equally far from both sides. Prisms fill what those lines enclose.
 *
 * @param rings Each ring with the solid to the left of its sides, the outer one first.
 * @param depth More than twice the radius of the edge.
 */
export function rimmedCells(
  rings: readonly (readonly IAutoMovieVector2[])[],
  depth: number,
  edge: IAutoMovieModelEdge,
  moments: boolean = true,
): readonly IModelForm[] | null {
  const outlines = rings.map((ring) => cornersOf(ring, edge.radius));
  const [outer, ...holes] = outlines.map(
    (corners) => corners?.map(({ inner }) => inner) ?? null,
  );
  if (!outer || !holes.every((hole) => hole !== null)) return null;
  const core = triangulatePlanarParts(outer, holes, "extrusion");
  if (!core.success) return null;
  const rows = edgeRows(edge);
  const cells: (IModelForm | null)[] = core.value.flatMap(
    ({ points, triangles }) =>
      mergeConvexPolygons(points, triangles).map((loop) =>
        prismCell(loop, depth, 0, moments),
      ),
  );
  for (const corners of outlines)
    for (const [i, from] of corners!.entries()) {
      const to: ICorner = corners![(i + 1) % corners!.length]!;
      cells.push(
        convexCell(
          rows.flatMap(({ first, second }) =>
            [from, to].flatMap(({ at, inner }): IAutoMovieVector3[] => {
              const share: number = first / edge.radius;
              const [x, y] = [
                at.x + share * (inner.x - at.x),
                at.y + share * (inner.y - at.y),
              ];
              return [
                { x, y, z: depth / 2 - second },
                { x, y, z: second - depth / 2 },
              ];
            }),
          ),
          moments,
        ),
      );
    }
  return cells.filter((cell) => cell !== null);
}

/** Each corner of a ring with the place one inset from both of its sides, or null where a side is too short for both of its own. */
function cornersOf(
  ring: readonly IAutoMovieVector2[],
  inset: number,
): readonly ICorner[] | null {
  const sides = ring.flatMap(
    (
      at,
      i,
    ): { at: IAutoMovieVector2; along: IAutoMovieVector2; size: number }[] => {
      const next: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
      const size: number = hypotBinary64(next.x - at.x, next.y - at.y);
      return size === 0
        ? []
        : [
            {
              at,
              along: { x: (next.x - at.x) / size, y: (next.y - at.y) / size },
              size,
            },
          ];
    },
  );
  // How far a corner's place falls behind it along both sides: the tangent of half the turn.
  const leans: number[] = sides.map(({ along }, i) => {
    const { along: before } = sides[(i || sides.length) - 1]!;
    return (before.x * along.y - before.y * along.x) / (1 + before.x * along.x + before.y * along.y);
  });
  if (
    sides.some(({ size }, i) => !(size > inset * (leans[i]! + leans[(i + 1) % sides.length]!)))
  )
    return null;
  return sides.map(({ at, along }, i) => ({
    at,
    inner: {
      x: at.x + inset * (leans[i]! * along.x - along.y),
      y: at.y + inset * (leans[i]! * along.y + along.x),
    },
  }));
}

/** A corner of an outline and the place within it where the rounding ends. */
interface ICorner {
  readonly at: IAutoMovieVector2;
  readonly inner: IAutoMovieVector2;
}
