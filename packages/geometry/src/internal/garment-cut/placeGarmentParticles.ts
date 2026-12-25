import type {
  IAutoMovieGarmentControl,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { segmentShare } from "../segment-geometry/segmentShare";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Find where each particle of one mesh of a garment lies on another mesh of the same cut.
 *
 * A vertex inside a piece lies in a face of the other mesh, by its place in the flat
 * chart. A vertex on the outline keeps to the other outline, so a hem stays on the hem
 * and the two sides of a seam stay on the seam. The copies of a sewn particle share its
 * place evenly.
 *
 * Both meshes are one flat cloth, so a place has no distance from its triangle.
 *
 * @reference [Blender](https://github.com/blender/blender): a surface deformed by the weights of a cage triangle, the method alone
 */
export function placeGarmentParticles(
  from: IAutoMovieGarmentTopology,
  onto: IAutoMovieGarmentTopology,
): IAutoMovieGarmentControl.IPlace[] {
  const faces: Map<string, number[]> = new Map();
  for (let i: number = 0; i < onto.indices.length; i += 3)
    add(faces, onto.panels[onto.indices[i]!]!, i);
  const sides: Map<string, [number, number][]> = new Map();
  for (const side of outline(onto)) add(sides, onto.panels[side[0]]!, side);
  const edging: ReadonlySet<number> = new Set(outline(from).flat());

  const shares: Map<number, number>[] = from.masses.map(() => new Map());
  const copies: number[] = from.masses.map(() => 0);
  for (const particle of from.particles) ++copies[particle]!;
  for (const [vertex, point] of from.flat.entries()) {
    const particle: number = from.particles[vertex]!;
    const panel: string = from.panels[vertex]!;
    const place = edging.has(vertex)
      ? besides(point, sides.get(panel)!, onto.flat)
      : within(point, faces.get(panel)!, onto);
    for (const [corner, weight] of place) {
      const target: number = onto.particles[corner]!;
      if (weight > 0)
        shares[particle]!.set(target, (shares[particle]!.get(target) ?? 0) + weight / copies[particle]!);
    }
  }
  return shares.map((row) => ({
    particles: [...row.keys()],
    weights: [...row.values()],
  }));
}

function add<T>(rows: Map<string, T[]>, key: string, value: T): void {
  const row: T[] | undefined = rows.get(key);
  if (row) row.push(value);
  else rows.set(key, [value]);
}

/** Sides of the flat pieces that belong to one face, as draw vertices. */
function outline(
  { indices, flat }: IAutoMovieGarmentTopology,
): [number, number][] {
  const sides: Map<number, [number, number]> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    if (!sides.delete(b * flat.length + a))
      sides.set(a * flat.length + b, [a, b]);
  }
  return [...sides.values()];
}

/** The nearest place on an outline. */
function besides(
  { x, y }: IAutoMovieVector2,
  sides: readonly (readonly [number, number])[],
  flat: readonly IAutoMovieVector2[],
): [number, number][] {
  let least: number = Infinity;
  let place: [number, number][] = [];
  for (const [u, v] of sides) {
    const [a, b] = [flat[u]!, flat[v]!];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const share: number = segmentShare(
      dx * (x - a.x) + dy * (y - a.y),
      dx * dx + dy * dy,
    );
    const distance: number = hypotBinary64(
      a.x + share * dx - x,
      a.y + share * dy - y,
    );
    if (distance >= least) continue;
    least = distance;
    place = [[u, 1 - share], [v, share]];
  }
  return place;
}

/** The nearest place on a face. */
function within(
  { x, y }: IAutoMovieVector2,
  faces: readonly number[],
  { flat, indices }: IAutoMovieGarmentTopology,
): [number, number][] {
  const weights: Float64Array = new Float64Array(3);
  let least: number = Infinity;
  let place: [number, number][] = [];
  for (const face of faces) {
    const corners: number[] = [
      indices[face]!,
      indices[face + 1]!,
      indices[face + 2]!,
    ];
    const [a, b, c] = corners.map(
      (corner) => flat[corner]!,
    ) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
    const distance: number = closestPointOnTriangle(
      x,
      y,
      0,
      a.x,
      a.y,
      0,
      b.x,
      b.y,
      0,
      c.x,
      c.y,
      0,
      weights,
    );
    if (distance >= least) continue;
    least = distance;
    place = corners.map((corner, i) => [corner, weights[i]!]);
    if (distance === 0) break;
  }
  return place;
}
