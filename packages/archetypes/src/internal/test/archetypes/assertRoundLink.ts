import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";

/** Check the drawn width and the cylindrical span between the two round tips. */
export function assertRoundLink(
  source: IAutoMovieModelPart,
  { id, geometry }: IAutoMovieModelPart,
): void {
  const original = source.geometry;
  assert.ok(original.type === "primitive" && original.shape.type === "capsule", id);
  assert.ok(geometry.type === "mesh", id);
  const { positions } = geometry.mesh;
  const { radius, height } = original.shape;
  const error = 64 * Number.EPSILON * Math.max(1, radius);
  const half = height / 2;
  let widest = 0;
  let first = Infinity;
  let last = -Infinity;
  let narrowest = Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!;
    const y = positions[i + 1]!;
    const z = positions[i + 2]!;
    const squared = x * x + z * z;
    widest = Math.max(widest, squared);
    if (Math.abs(y) <= half + error) narrowest = Math.min(narrowest, squared);
    if (Math.abs(Math.sqrt(squared) - radius) <= error) {
      first = Math.min(first, y);
      last = Math.max(last, y);
    }
  }
  const extent = Math.sqrt(widest);
  assert.ok(Math.abs(extent - radius) <= error, `${id} radius ${extent} vs ${radius}`);
  assert.ok(Math.abs(first + half) <= error && Math.abs(last - half) <= error,
    `${id} full width spans ${first} to ${last} vs ${-half} to ${half}`);
  assert.ok(Math.abs(Math.sqrt(narrowest) - radius) <= error,
    `${id} narrows to ${Math.sqrt(narrowest)} vs ${radius}`);
}
