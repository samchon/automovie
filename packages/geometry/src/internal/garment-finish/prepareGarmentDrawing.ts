import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentDrawing } from "./IGarmentDrawing";
import type { IGarmentStencil } from "./IGarmentStencil";
import type { IGarmentSurface } from "./IGarmentSurface";
import { garmentLineKey } from "./garmentLineKey";
import { refineGarmentSurface } from "./refineGarmentSurface";

/** Divide every face of a sewn cloth `levels` times along the curve of the cloth. */
export function prepareGarmentDrawing(
  { flat, particles, indices, masses, rims, corners = [], plies, folds = [], sites }: IAutoMovieGarmentTopology,
  levels: number,
): IGarmentDrawing {
  let surface: IGarmentSurface = {
    points: particles,
    flat: flat.flatMap(({ x, y }) => [x, y]),
    indices,
    count: masses.length,
    ...(sites && { sites }),
    creases: new Set(
      folds.flatMap(({ degrees, edges }) =>
        degrees
          ? edges.map(([a, b]) => garmentLineKey(particles[a]!, particles[b]!))
          : [],
      ),
    ),
    corners: new Set(corners),
  };
  const stacks: Map<number, number> = new Map(
    rims.flatMap((rim) =>
      rim.particles.map((point): [number, number] => [point, 1]),
    ),
  );
  if (plies) for (const [i, point] of particles.entries())
    if (stacks.has(point))
      stacks.set(point, Math.max(stacks.get(point)!, plies[i]!));
  const curved: IGarmentStencil[] = [];
  const straight: (readonly [number, number])[] = [];
  for (let level: number = 0; level < levels; ++level) {
    const { surface: next, added, divided } = refineGarmentSurface(surface);
    // A new point of an edge has the finish of the line it divides.
    for (const [i, ends] of divided.entries()) {
      const [a, b]: (number | undefined)[] = ends.map((point) =>
        stacks.get(point),
      );
      if (a !== undefined && b !== undefined)
        stacks.set(surface.count + i, Math.min(a, b));
    }
    surface = next;
    curved.push(...added);
    straight.push(...divided);
  }
  const solved: number = masses.length;
  const { count } = surface;

  return { surface, solved, stacks, place: (positions) => {
    const bent: Float64Array = new Float64Array(3 * count);
    for (let i: number = 0; i < 3 * solved; ++i) bent[i] = positions[i]!;
    const level: Float64Array = bent.slice();
    for (let i: number = 0, at: number = 3 * solved; i < curved.length; ++i) {
      const [a, b]: readonly [number, number] = straight[i]!;
      for (let axis: number = 0; axis < 3; ++axis, ++at) {
        let sum: number = 0;
        for (const [point, weight] of curved[i]!)
          sum += weight * bent[3 * point + axis]!;
        bent[at] = sum;
        level[at] = (level[3 * a + axis]! + level[3 * b + axis]!) / 2;
      }
    }
    return { flat: level, bent };
  } };
}
