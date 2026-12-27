import type { IAutoMovieVector3 } from "@automovie/interface";

import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";

/**
 * Prepare how triangles stand around a line.
 *
 * Where every triangle that comes into a tube faces the line and each of its edges there has one
 * neighbour that runs through it the other way, a triangle and its neighbour lie on both sides of their
 * edge, seen along the line. So the surface goes on across the whole tube without a gap or a fold, and it
 * is nowhere steeper than its steepest triangle.
 *
 * @param corners Nine numbers for each triangle, counterclockwise from outside.
 * @param hierarchy The same triangles in boxes.
 */
export function prepareTriangleSheet(
  corners: Float64Array,
  hierarchy: IRayHierarchy,
): NonNullable<ISurfaceLineBody["sheet"]> {
  let open: Uint8Array | null = null;
  return (from, along, radius, near, far) => {
    if (open === null) open = findOpenEdges(corners);
    const side: IAutoMovieVector3 = normalize(
      cross(
        along,
        Math.abs(along.y) < 1 / 2 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 },
      ),
    );
    const other: IAutoMovieVector3 = cross(along, side);
    const range = (
      axis: "x" | "y" | "z",
    ): readonly [least: number, most: number] => {
      const wide: number = radius *
        (Math.abs(side[axis]) +
        Math.abs(other[axis]));
      const [first, last]: readonly [number, number] = [
        from[axis] + near * along[axis],
        from[axis] + far * along[axis],
      ];
      return [Math.min(first, last) - wide, Math.max(first, last) + wide];
    };
    const ranges: readonly (readonly [number, number])[] = [
      range("x"),
      range("y"),
      range("z"),
    ];
    const seen = (at: number): Seen => {
      const way: IAutoMovieVector3 = subtract(
        { x: corners[at]!, y: corners[at + 1]!, z: corners[at + 2]! },
        from,
      );
      return [dot(way, side), dot(way, other), dot(way, along)];
    };

    const normals: IAutoMovieVector3[] = [];
    let against: number = 1;
    const nodes: number[] = hierarchy.first.length === 0 || corners.length === 0
      ? []
      : [0];
    for (
      let node: number | undefined = nodes.pop();
      node !== undefined;
      node = nodes.pop()
    ) {
      const box: number = 6 * node;
      if (
        ranges.some(([least, most], axis) => hierarchy.box[box + axis]! > most || hierarchy.box[box + 3 + axis]! < least)
      )
        continue;
      if (hierarchy.leftChild[node]! >= 0) {
        nodes.push(hierarchy.leftChild[node]!, hierarchy.rightChild[node]!);
        continue;
      }
      for (
        let position: number = hierarchy.first[node]!;
        position < hierarchy.first[node]! + hierarchy.span[node]!;
        ++position
      ) {
        const triangle: number = hierarchy.order[position]!;
        const [a, b, c]: readonly [Seen, Seen, Seen] = [
          seen(9 * triangle),
          seen(9 * triangle + 3),
          seen(9 * triangle + 6),
        ];
        if (!comesIn([a, b, c])) continue;
        const [u, v]: readonly [Seen, Seen] = [
          [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        ];
        const normal: IAutoMovieVector3 = normalize({
          x: u[1] * v[2] - u[2] * v[1],
          y: u[2] * v[0] - u[0] * v[2],
          z: u[0] * v[1] - u[1] * v[0],
        });
        const faces: number = -normal.z;
        if (!(faces > 0)) return null;
        const edges: readonly (readonly [Seen, Seen])[] = [
          [a, b],
          [b, c],
          [c, a],
        ];
        if (
          edges.some((edge, number) => open![3 * triangle + number] === 1 && comesIn(edge))
        )
          return null;
        against = Math.min(against, faces);
        normals.push(normal);
      }
    }
    const [first]: readonly IAutoMovieVector3[] = normals;
    if (first === undefined) return null;
    const flat: boolean = normals.every(
      (one) => 1 - dot(one, first) <= nestedCoordinateRounding(1),
    );
    return { against, bend: flat ? 0 : Infinity, flat };

    /** Whether something of a triangle or an edge lies in the square tube, cut at its six sides one after the other. */
    function comesIn(shape: readonly Seen[]): boolean {
      let left: readonly Seen[] = shape;
      for (
        const [axis, sign, bound] of
        [
          [0, 1, radius],
          [0, -1, radius],
          [1, 1, radius],
          [1, -1, radius],
          [2, 1, far],
          [2, -1, -near],
        ] as const
      ) {
        const beyond = (one: Seen): number => sign * one[axis] - bound;
        const cut: Seen[] = [];
        for (const [index, one] of left.entries()) {
          const next: Seen = left[(index + 1) % left.length]!;
          const [here, there]: readonly [number, number] = [
            beyond(one),
            beyond(next),
          ];
          if (here <= 0) cut.push(one);
          if (here * there >= 0) continue;
          const share: number = here / (here - there);
          cut.push([
            one[0] + share * (next[0] - one[0]),
            one[1] + share * (next[1] - one[1]),
            one[2] + share * (next[2] - one[2]),
          ]);
        }
        if (cut.length === 0) return false;
        left = cut;
      }
      return true;
    }
  };
}

/** A corner seen from the line: across it both ways, and along it. */
type Seen = readonly [side: number, other: number, along: number];

/** Mark each edge that has not exactly one neighbour which runs through it the other way, three for each triangle. */
function findOpenEdges(corners: Float64Array): Uint8Array {
  const count: number = corners.length / 9;
  // Adding 0 makes one place of 0 and -0.
  const nameOf = (triangle: number, corner: number): string => {
    const at: number = 9 * triangle + 3 * (corner % 3);
    return `${corners[at]! + 0},${corners[at + 1]! + 0},${corners[at + 2]! + 0}`;
  };
  const runs: Map<string, number> = new Map();
  const edges: (readonly [string, string])[] = [];
  for (let triangle: number = 0; triangle < count; ++triangle)
    for (let corner: number = 0; corner < 3; ++corner) {
      const [start, end]: readonly [string, string] = [
        nameOf(triangle, corner),
        nameOf(triangle, corner + 1),
      ];
      const run: string = `${start} ${end}`;
      const before: number | undefined = runs.get(run);
      runs.set(run, before === undefined ? 1 : before + 1);
      edges.push([run, `${end} ${start}`]);
    }
  return Uint8Array.from(
    edges,
    ([run, back]) => (runs.get(run) === 1 && runs.get(back) === 1 ? 0 : 1),
  );
}
