import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { meshOf } from "../mesh-building/meshOf";
import { drawingBudget } from "../model-form/drawingBudget";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { roundSegments } from "../model-form/roundSegments";
import { addScaled, dot, length, scale } from "../vectors/vector3";
import type { IFinishRuler } from "./IFinishRuler";

type Face = IAutoMovieModelDrawingFinish.IRecessPlace["face"];
const FACES: readonly Face[] = ["x", "y", "z", "-x", "-y", "-z"];

/**
 * Project the six grids onto a unit sphere before scaling to the cell. Each
 * recessed tile connects its exact boundary to concentric rings. Every ring
 * follows the same rays in the tangent plane, so no two walls can cross.
 */
export function finishRecessed(
  { divisions, places, profile }: IAutoMovieModelDrawingFinish.IRecessed,
  { half }: IFinishRuler,
): IAutoMovieMesh {
  if (!Number.isSafeInteger(divisions) || divisions < 2)
    throw new RangeError("A recessed sphere needs at least two divisions.");
  if (profile.length < 2 || profile[0]![1] !== 0 || profile.at(-1)![0] !== 0 ||
    profile.at(-1)![1] <= 0)
    throw new RangeError("A recess runs from a lip at the surface to the middle below it.");
  let width = 1, depth = -1;
  for (const [w, d] of profile) {
    if (w < 0 || w >= width || d < depth || d >= 1)
      throw new RangeError("A recess must narrow inward and end short of the centre.");
    width = w;
    depth = d;
  }
  const tiles = 6 * divisions * divisions;
  if (places && (!places.length || places.length > tiles))
    throw new RangeError("A recessed sphere needs distinct places on its grid.");
  const size = Math.max(half.x, half.y, half.z);
  // Eight or more edges per side resolve the circular lip, including the
  // smaller angular steps toward a corner of a tile.
  const steps = 2 * Math.max(4, roundSegments(size, 90 / divisions));
  drawingBudget(tiles * (steps + 1) * (steps + 1) +
    (places?.length ?? tiles) * (4 * steps * (profile.length - 1) + 1));
  const selected = new Set<number>();
  for (const { face, column, row } of places ?? []) {
    const side = FACES.indexOf(face);
    const key = (side * divisions + row) * divisions + column;
    if (side < 0 || [column, row].some((i) => !Number.isSafeInteger(i) || i < 0 || i >= divisions)
      || selected.has(key))
      throw new RangeError("Each recess needs its own place inside the grid.");
    selected.add(key);
  }
  const positions: number[] = [], indices: number[] = [];
  const count = divisions * steps;
  const coordinates = Array.from({ length: count + 1 }, (_, i) => {
    if (i === 0) return -1;
    if (i === count) return 1;
    const angle = ((2 * i - count) / count) * (Math.PI / 4);
    return sinBinary64(angle) / cosBinary64(angle);
  });
  function vertex(point: IAutoMovieVector3): number {
    const index = positions.length / 3;
    positions.push(point.x * half.x, point.y * half.y, point.z * half.z);
    return index;
  }
  const border = new Map<number, number>();
  for (const [side, face] of FACES.entries()) {
    const sign = side < 3 ? 1 : -1;
    const axis = face.at(-1);
    function point(u: number, v: number): IAutoMovieVector3 {
      if (axis === "x") return { x: sign, y: sign * u, z: v };
      if (axis === "y") return { x: v, y: sign, z: sign * u };
      return { x: sign * u, y: v, z: sign };
    }
    function corner(i: number, j: number): number {
      // The integer address on the cube is common to both sides of a seam.
      const p = point(2 * i / count - 1, 2 * j / count - 1);
      const at = (x: number): number => Math.round((x + 1) * count / 2);
      const key = (at(p.x) * (count + 1) + at(p.y)) * (count + 1) + at(p.z);
      let id = border.get(key);
      if (id !== undefined) return id;
      const q = point(coordinates[i]!, coordinates[j]!);
      id = vertex(scale(q, 1 / length(q)));
      border.set(key, id);
      return id;
    }
    for (let row = 0; row < divisions; row++)
      for (let column = 0; column < divisions; column++) {
        const x = column * steps, y = row * steps;
        if (
          places &&
          !selected.has((side * divisions + row) * divisions + column)
        ) {
          for (let j = y; j < y + steps; ++j)
            for (let i = x; i < x + steps; ++i) {
              const a = corner(i, j), b = corner(i + 1, j);
              const c = corner(i + 1, j + 1), d = corner(i, j + 1);
              indices.push(a, b, c, a, c, d);
            }
          continue;
        }
        const u = coordinates[x + steps / 2]!, v = coordinates[y + steps / 2]!;
        const centre = point(u, v);
        const norm = length(centre);
        const normal = scale(centre, 1 / norm);
        // Distance in the tangent plane to the intersection with a side
        // plane, whose normal has length sqrt(1 + edge²).
        function room(middle: number, edge: number): number {
        const sine = Math.abs(middle - edge) /
            (norm *
            Math.sqrt(1 + edge * edge));
        return sine / Math.sqrt(1 - sine * sine);
      }
        const radius = Math.min(
          room(u, coordinates[x]!),
          room(u, coordinates[x + steps]!),
          room(v, coordinates[y]!),
          room(v, coordinates[y + steps]!),
        );
        const rays: IAutoMovieVector3[] = [];
        let outer: number[] = [];
        function edge(i: number, j: number): void {
        outer.push(corner(i, j));
        const q = point(coordinates[i]!, coordinates[j]!);
        const tangent = addScaled(q, normal, -dot(q, normal));
        rays.push(scale(tangent, radius / length(tangent)));
      }
        for (let k = 0; k < steps; ++k) edge(x + k, y);
        for (let k = 0; k < steps; ++k) edge(x + steps, y + k);
        for (let k = 0; k < steps; ++k) edge(x + steps - k, y + steps);
        for (let k = 0; k < steps; ++k) edge(x, y + steps - k);
        for (const [w, d] of profile) {
          const inner = w === 0
            ? [vertex(scale(normal, 1 - d))]
            : rays.map((ray) => {
                const q = addScaled(normal, ray, w);
                return vertex(scale(q, (1 - d) / length(q)));
              });
          for (let i = 0; i < outer.length; ++i) {
            const next = (i + 1) % outer.length;
            if (w === 0) indices.push(outer[i]!, outer[next]!, inner[0]!);
            else indices.push(outer[i]!, outer[next]!, inner[next]!, outer[i]!, inner[next]!, inner[i]!);
          }
          outer = inner;
        }
      }
  }
  return creaseMesh(
    modelDrawingMesh({ type: "mesh", mesh: meshOf(positions, indices) }),
  );
}
