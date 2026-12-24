import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieRigLooseSheet,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IGarmentCloth } from "./IGarmentCloth";

/**
 * Make a sheet of a sewn cloth.
 *
 * It begins where it was put, and its flat pieces are its shape without strain. So what
 * was stretched and bent there pulls back. Its mass is that of the garment, spread evenly
 * over the pieces. The first thread of a triangle is the warp of its piece.
 *
 * Plies share a stretch, so they are as many times as heavy, as thick and as hard to stretch as one
 * cloth. Loose ones would bend as so many cloths and one solid cloth as the cube of them. A sewn or
 * interlined stack lies between, at the square.
 *
 * @param positions Where each draw vertex begins, as `XYZ` triples.
 * @param points The point of each particle. All that one point joins begins in the middle.
 * @param over Ids of the sheets inside of it.
 */
export function garmentSheet(
  { pattern }: Pick<IAutoMovieGarmentCut, "pattern">,
  { flat, particles, indices, masses, panels, plies }: IAutoMovieGarmentTopology,
  fabric: IGarmentCloth,
  positions: ArrayLike<number>,
  id: string,
  points: readonly number[],
  over: readonly string[],
): IAutoMovieRigLooseSheet {
  const counts: number[] = [];
  for (const particle of particles) counts[points[particle]!] = (counts[points[particle]!] ?? 0) + 1;
  const rest: Float64Array = new Float64Array(3 * counts.length);
  for (const [row, particle] of particles.entries()) {
    const point: number = points[particle]!;
    for (let axis: number = 0; axis < 3; ++axis)
      rest[3 * point + axis]! += positions[3 * row + axis]! / counts[point]!;
  }
  const grains: ReadonlyMap<string, IAutoMovieVector2> = new Map(
    pattern.panels.map((panel) => [panel.id, panel.grain]),
  );
  const pieces: number[] = [];
  const threads: number[] = [];
  /** Plies of each triangle. */
  const stacks: number[] = [];
  /** Square metres of cloth, each ply counted. */
  let area: number = 0;
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [
      flat[indices[first]!]!,
      flat[indices[first + 1]!]!,
      flat[indices[first + 2]!]!,
    ];
    const stack: number = plies === undefined
      ? 1
      : (plies[indices[first]!]! + plies[indices[first + 1]!]! + plies[indices[first + 2]!]!) / 3;
    stacks.push(stack);
    area +=
      (stack *
      Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))) / 2;
    pieces.push(a.x, a.y, b.x, b.y, c.x, c.y);
    const { x, y } = grains.get(panels[indices[first]!]!)!;
    const length: number = Math.sqrt(x * x + y * y);
    threads.push(x / length, y / length, 0);
  }
  const density: number = masses.reduce((sum, mass) => sum + mass, 0) / area;
  const runs: { readonly from: number; count: number; readonly stack: number }[] = [];
  for (const [cell, stack] of stacks.entries()) {
    const last = runs[runs.length - 1];
    if (last?.stack === stack) ++last.count;
    else runs.push({ from: cell, count: 1, stack });
  }
  const thick: readonly IAutoMovieRigLooseSheet.IPanel[] = runs.filter((
    { stack },
  ) => stack !== 1).map(
    ({ from, count, stack }) => ({
      from,
      count,
      thickness: stack * fabric.thickness,
      density: stack * density,
      stretch: fabric.warp && stack * fabric.warp,
      across: fabric.weft && stack * fabric.weft,
      shear: fabric.shear && stack * fabric.shear,
      bend: stack ** 2 * fabric.bending,
    }),
  );
  return {
    type: "sheet",
    id,
    rest,
    fixed: [],
    material: fabric.id,
    ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
    triangles: Uint32Array.from(indices, (row) => points[particles[row]!]!),
    flat: Float64Array.from(pieces),
    thickness: fabric.thickness,
    density,
    stretch: fabric.warp,
    across: fabric.weft,
    shear: fabric.shear,
    bend: fabric.bending,
    thread: Float64Array.from(threads),
    ...(thick.length === 0 ? {} : { panels: thick }),
    ...(over.length === 0 ? {} : { over }),
  };
}
