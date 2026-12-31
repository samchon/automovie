import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";

/** Measure a sewn opening along the edges of its flat triangles, in metres. */
export function measureGarmentGirth(cut: IAutoMovieGarmentCut, opening: string): number {
  assert.ok(cut.topology);
  const { flat, particles, rims, indices } = cut.topology;
  const rim = rims.find(({ names }) => names.every((name) => name === opening));
  assert.ok(rim && rim.particles.length > 0, opening);
  const next = new Map<number, number>();
  const lengths = new Map<number, number>();
  for (const [k, point] of rim.particles.entries())
    next.set(point, rim.particles[(k + 1) % rim.particles.length]!);
  for (let k: number = 0; k < indices.length; ++k) {
    const a = indices[k]!;
    const b = indices[k % 3 === 2 ? k - 2 : k + 1]!;
    const u = particles[a]!;
    const v = particles[b]!;
    if (next.get(u) !== v && next.get(v) !== u) continue;
    const first = next.get(u) === v ? u : v;
    lengths.set(first, AutoMovieGeometryMath.hypot(flat[b]!.x - flat[a]!.x, flat[b]!.y - flat[a]!.y));
  }
  assert.equal(lengths.size, rim.particles.length, opening);
  return rim.particles.reduce((sum, point) => sum + lengths.get(point)!, 0);
}
