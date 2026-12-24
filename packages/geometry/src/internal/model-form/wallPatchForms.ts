import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot, length, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";

/** The quads of a whole patch, by corner. */
const PATCH: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];

/**
 * The two ways to cut a patch into two prisms, by corner: along the diagonals
 * from `i` of the first section to `j` of the second, or from `j` to `i`. A
 * prism lists its outer triangle and then its inner one. The first of a pair
 * turns with the patch, the second against it.
 */
const CUTS: readonly (readonly [readonly number[], readonly number[]])[] = [
  [
    [0, 1, 5, 3, 2, 6],
    [0, 4, 5, 3, 7, 6],
  ],
  [
    [0, 1, 4, 3, 2, 7],
    [1, 4, 5, 2, 7, 6],
  ],
];

/** The three side quads of a prism. */
const SIDES: readonly (readonly number[])[] = [
  [0, 1, 4, 3],
  [1, 2, 5, 4],
  [0, 2, 5, 3],
];

/**
 * A prism's three tetrahedra, turning alike. Every side quad is cut from its
 * earlier outer corner to its later inner one.
 */
const TETRAHEDRA: readonly (readonly number[])[] = [
  [0, 1, 2, 5],
  [0, 4, 1, 5],
  [0, 3, 4, 5],
];

/**
 * The convex cells of one patch of a lofted wall.
 *
 * `points` are the outer and inner corners `outer i, outer j, inner j, inner i`
 * of one section and then of the next. A patch whose six quads are flat is one
 * cell. A warped one is cut into two prisms, and a prism that still has a warped
 * side into three tetrahedra. Of the two cuts, the one whose least tetrahedron
 * is larger is taken: no neighbour shares the quads they cut. A cell without a
 * volume, as where a wall runs out to an edge, takes no space and is left out.
 * A patch that has none at all, or that passes through itself, has no cell and
 * is told.
 *
 * Gmsh cd8e5ab src/mesh/meshGRegionExtruded.cpp:325-367 cuts each side quad of
 * a prism from its lowest node, a choice the prisms on both sides share. Here
 * the order is outer before inner, `i` before `j` and first before second
 * section, which gives every patch the same three tetrahedra, so the cells
 * neither overlap nor leave a gap.
 */
export function wallPatchForms(
  points: readonly IAutoMovieVector3[], where: string, tell: (
    reason: string,
  ) => void,
): IModelForm[] {
  const whole: IModelForm | null = convexCell(points);
  if (whole === null) {
    tell(`The wall has no volume at ${where}`);
    return [];
  }
  if (supported(whole, points, PATCH)) return [whole];
  let least: number = -Infinity;
  let cut: IAutoMovieVector3[][] = [];
  for (const pair of CUTS) {
    const prisms: IAutoMovieVector3[][] = pair.map((corners) =>
      pick(points, corners),
    );
    const turns: number[] = prisms.flatMap((prism, half: number) =>
      TETRAHEDRA.map((corners) => (half ? -1 : 1) * turn(pick(prism, corners))),
    );
    // Every cell turns one way, or the wall passes through itself.
    const smallest: number = Math.max(Math.min(...turns), -Math.max(...turns));
    if (smallest <= least) continue;
    least = smallest;
    cut = prisms;
  }
  // A corner that is off by the hull's rounding turns a cell by that over the patch's square.
  const { radius, tolerance } = whole.cell!.hull;
  if (least < -tolerance * (2 * radius) ** 2) {
    tell(`The wall passes through itself at ${where}`);
    return [];
  }
  return cut.flatMap((prism): IModelForm[] => {
    const cell: IModelForm | null = convexCell(prism);
    if (cell === null) return [];
    return supported(cell, prism, SIDES)
      ? [cell]
      : TETRAHEDRA.flatMap((corners): IModelForm[] => {
          const part: IModelForm | null = convexCell(pick(prism, corners));
          return part === null ? [] : [part];
        });
  });
}

function pick(
  points: readonly IAutoMovieVector3[],
  corners: readonly number[],
): IAutoMovieVector3[] {
  return corners.map((k: number): IAutoMovieVector3 => points[k]!);
}

/** Whether each quad lies on a supporting plane of the hull of the points. */
function supported(
  form: IModelForm,
  points: readonly IAutoMovieVector3[],
  quads: readonly (readonly number[])[],
): boolean {
  const tolerance: number = form.cell!.hull.tolerance;
  for (const quad of quads) {
    const a: IAutoMovieVector3 = points[quad[0]!]!;
    const normal: IAutoMovieVector3 = cross(
      subtract(points[quad[1]!]!, a),
      subtract(points[quad[2]!]!, a),
    );
    const within: number = length(normal) * tolerance;
    const distances: number[] = points.map((p: IAutoMovieVector3): number =>
      dot(normal, subtract(p, a)),
    );
    if (!within || Math.abs(distances[quad[3]!]!) > within ||
      (Math.min(...distances) < -within &&
        Math.max(...distances) > within)) return false;
  }
  return true;
}

/** Six times a tetrahedron's signed volume. */
function turn([a, b, c, d]: readonly IAutoMovieVector3[]): number {
  return dot(cross(subtract(b!, a!), subtract(c!, a!)), subtract(d!, a!));
}
