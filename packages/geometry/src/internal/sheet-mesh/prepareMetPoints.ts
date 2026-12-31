import type { IAutoMovieMeshQueryHierarchy, IAutoMovieVector3 } from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";

interface ICell extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly first: number;
}

/** Prepare only the planar cells of this piece for repeated holds. */
export function prepareMetPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  repeated: boolean,
) {
  let root: IAutoMovieMeshQueryHierarchy<ICell> | undefined;
  return (shape: readonly IAutoMovieVector3[], rounding: number) => {
    if (repeated && shape.length > 1) root ??= indexCells(points, triangles);
    return readIntersections(points, triangles, shape, rounding, root);
  };
}

function indexCells(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
) {
  const cells: ICell[] = [];
  for (let first = 0; first < triangles.length; first += 3) {
    const a = points[triangles[first]!]!;
    const b = points[triangles[first + 1]!]!;
    const c = points[triangles[first + 2]!]!;
    const lx = Math.min(a.x, b.x, c.x);
    const hx = Math.max(a.x, b.x, c.x);
    const lz = Math.min(a.z, b.z, c.z);
    const hz = Math.max(a.z, b.z, c.z);
    cells.push({
      first,
      low: [lx, 0, lz],
      high: [hx, 0, hz],
      centre: [(lx + hx) / 2, 0, (lz + hz) / 2],
    });
  }
  return buildMeshQueryHierarchy(cells);
}

function readIntersections(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  shape: readonly IAutoMovieVector3[],
  rounding: number,
  root?: IAutoMovieMeshQueryHierarchy<ICell>,
): ReadonlySet<number> {
  const met = new Set<number>();
  const axes = shape.map((a, i) => axis(a, shape[(i + 1) % shape.length]!));
  if (root && axes.length > 1) {
    const candidates: number[] = [];
    visit(root);
    // The order of the returned set follows the original triangle order.
    candidates.sort((a, b) => a - b);
    for (const first of candidates) test(first);

    function visit(node: IAutoMovieMeshQueryHierarchy<ICell>): void {
      if (separated(node)) return;
      if (node.type === "branch") {
        visit(node.left);
        visit(node.right);
      } else for (const cell of node.triangles)
        if (!separated(cell)) candidates.push(cell.first);
    }
  } else for (let first = 0; first < triangles.length; first += 3) test(first);
  return met;

  // Only the original shape normals can reject an entire box. An extra
  // coordinate axis could reject a grazing contact admitted by the slack.
  function separated({ low, high }: Pick<ICell, "low" | "high">): boolean {
    for (const { dx, dz, min, max, slack } of axes) {
      const hi = dz * (dz < 0 ? low : high)[0]! - dx * (dx < 0 ? high : low)[2]!;
      const lo = dz * (dz < 0 ? high : low)[0]! - dx * (dx < 0 ? low : high)[2]!;
      if (min - hi > slack || lo - max > slack) return true;
    }
    return false;
  }

  function axis(a: IAutoMovieVector3, b: IAutoMovieVector3) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    let min = Infinity;
    let max = -Infinity;
    for (const point of shape) {
      const projection = dz * point.x - dx * point.z;
      min = Math.min(min, projection);
      max = Math.max(max, projection);
    }
    return { dx, dz, min, max, slack: rounding * Math.sqrt(dx * dx + dz * dz) };
  }

  function test(first: number): void {
    const a = points[triangles[first]!]!;
    const b = points[triangles[first + 1]!]!;
    const c = points[triangles[first + 2]!]!;
    for (const direction of axes) if (apart(direction)) return;
    if (apart(axis(a, b)) || apart(axis(b, c)) || apart(axis(c, a))) return;
    for (let i = first; i < first + 3; ++i) met.add(triangles[i]!);

    function apart({ dx, dz, min, max, slack }: ReturnType<typeof axis>): boolean {
      const u = dz * a.x - dx * a.z;
      const v = dz * b.x - dx * b.z;
      const w = dz * c.x - dx * c.z;
      return min - Math.max(u, v, w) > slack || Math.min(u, v, w) - max > slack;
    }
  }
}
