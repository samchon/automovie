import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Read the triangles of a solid in the frame of its link.
 *
 * A triangle that names a corner which does not exist is left out, and told. One without an
 * area has no side, and its edges belong to its neighbours too, so it is left out as well.
 *
 * A volume is closed when each edge is run through as often one way as the other. Corners at one
 * place count as one, because a surface may list a corner once for each picture that it carries. A
 * mesh that states a volume and is open is read as a surface without an inside, and that is told.
 */
export function listMeshCorners(
  solid: IAutoMovieRigSolidMesh,
  tell: (finding: IAutoMovieGeometryError) => void,
): IMeshCorners {
  const { positions, indices, closed, transform } = solid;
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    transform,
  );
  const count: number = Math.floor(positions.length / 3);
  const placed: Float64Array = new Float64Array(3 * count);
  /** The first corner at the same place as each one. */
  const own: Int32Array = new Int32Array(count);
  const places: Map<string, number> = new Map();
  for (let corner: number = 0; corner < count; ++corner) {
    const { x, y, z }: IAutoMovieVector3 = place({
      x: positions[3 * corner]!,
      y: positions[3 * corner + 1]!,
      z: positions[3 * corner + 2]!,
    });
    placed.set([x, y, z], 3 * corner);
    // Adding 0 makes one place of 0 and -0.
    const key: string = `${x + 0},${y + 0},${z + 0}`;
    const first: number | undefined = places.get(key);
    if (first === undefined) places.set(key, corner);
    own[corner] = first === undefined ? corner : first;
  }
  /** One corner of what each corner hangs together with. */
  const group: Int32Array = Int32Array.from(
    { length: count },
    (_, corner) => corner,
  );
  /** How much more often each edge is run through upward than downward. */
  const edges: Map<number, number> = new Map();
  const corners: number[] = [];
  const kept: number[] = [];
  let missing: number = 0;
  for (let at: number = 0; at + 2 < indices.length; at += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      indices[at]!,
      indices[at + 1]!,
      indices[at + 2]!,
    ];
    if (a >= count || b >= count || c >= count) {
      ++missing;
      continue;
    }
    const triangle: readonly [number, number, number] = [
      own[a]!,
      own[b]!,
      own[c]!,
    ];
    for (const [corner, from] of triangle.entries()) {
      const to: number = triangle[(corner + 1) % 3]!;
      if (from === to) continue;
      const key: number = Math.min(from, to) * count + Math.max(from, to);
      const before: number | undefined = edges.get(key);
      edges.set(
        key,
        (before === undefined ? 0 : before) + (from < to ? 1 : -1),
      );
      group[rootOf(from)] = rootOf(to);
    }
    if (isFlat(triangle)) continue;
    kept.push(triangle[0]);
    for (const corner of triangle)
      corners.push(placed[3 * corner]!, placed[3 * corner + 1]!, placed[3 * corner + 2]!);
  }
  if (missing > 0 || indices.length % 3 !== 0)
    tell(missGeometry("mesh", `Solid ${solid.id} has ${missing} triangles that name a corner beyond its ${count}, and ${indices.length % 3} numbers that make no triangle. They are left out.`, {
      path: "$input.indices", value: indices.length, expected: "Three numbers of corners that exist for each triangle", fix: "Repair the list of triangles.",
    }));
  const open: boolean = closed && [...edges.values()].some((sum) => sum !== 0);
  if (open)
    tell(missGeometry("mesh", `Solid ${solid.id} states a volume, and an edge of it has a side that is open. It is read as a surface without an inside.`, {
      path: "$input.closed", value: closed, expected: "Each edge between two triangles that run through it in opposite ways", fix: "Close the mesh, or state that it is open.",
    }));
  const seeds: Map<number, number> = new Map();
  for (const corner of kept)
    if (!seeds.has(rootOf(corner))) seeds.set(rootOf(corner), corner);
  return {
    corners: Float64Array.from(corners),
    holds: closed && !open ? "volume" : "nothing",
    seeds: Float64Array.from(
      [...seeds.values()].flatMap((corner) => [
        placed[3 * corner]!,
        placed[3 * corner + 1]!,
        placed[3 * corner + 2]!,
      ]),
    ),
  };

  function rootOf(corner: number): number {
    let root: number = corner;
    while (group[root] !== root) {
      group[root] = group[group[root]!]!;
      root = group[root]!;
    }
    return root;
  }
  function isFlat([a, b, c]: readonly [number, number, number]): boolean {
    const [bx, by, bz]: readonly [number, number, number] = [
      placed[3 * b]! - placed[3 * a]!,
      placed[3 * b + 1]! - placed[3 * a + 1]!,
      placed[3 * b + 2]! - placed[3 * a + 2]!,
    ];
    const [cx, cy, cz]: readonly [number, number, number] = [
      placed[3 * c]! - placed[3 * a]!,
      placed[3 * c + 1]! - placed[3 * a + 1]!,
      placed[3 * c + 2]! - placed[3 * a + 2]!,
    ];
    return by * cz === bz * cy && bz * cx === bx * cz && bx * cy === by * cx;
  }
}

/** What the triangles of a mesh give for a gap. */
interface IMeshCorners extends Pick<ISurfaceGapBody, "holds" | "seeds"> {
  /** Nine numbers for each triangle, in the frame of the link. */
  readonly corners: Float64Array;
}
