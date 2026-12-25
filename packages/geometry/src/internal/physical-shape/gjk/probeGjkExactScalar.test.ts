import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { probeGjkExactScalar } from "./probeGjkExactScalar";

type Vector = readonly [number, number, number];

/** The support vertex and the bound of the projections, of points packed as they come. */
function probe(points: readonly Vector[], [x, y, z]: Vector): { point: number[]; maximum: number } {
  const out: Float64Array = new Float64Array(4);
  probeGjkExactScalar(Float64Array.from(points.flat()), x, y, z, out);
  return { point: [...out.subarray(0, 3)], maximum: out[3]! };
}

describe("probeGjkExactScalar", () => {
  it("bounds every projection by the least that rounding allows, wherever the winner stands", () => {
    const cloud: readonly Vector[] = Array.from({ length: 48 }, (_, i): Vector =>
      [i * 0.03 - 0.7, Math.sin(i * 0.7) * 0.2, Math.cos(i * 1.1) * 0.2]);
    const direction: Vector = [1.3, 0.25, -0.1];
    for (const points of [cloud, [...cloud].reverse(), cloud.slice(0, 2), cloud.slice(0, 1)]) {
      const along: readonly number[] = points.map(([x, y, z]) => x * direction[0] + y * direction[1] + z * direction[2]);
      const most: number = Math.max(...along);
      const { point, maximum } = probe(points, direction);
      assert.deepEqual(point, [...points[along.indexOf(most)]!]);
      // Five rounded steps, each of at most the size of the sum of the absolute products.
      assert.ok(Math.abs(maximum - most) <= 5 * Number.EPSILON * 2, `${maximum} ${most}`);
    }
  });

  it("is exact where the products are, and takes the first of a tie", () => {
    assert.deepEqual(probe([[1, 2, 3], [3, 2, 1], [0, 0, 0]], [1, 1, 1]), { point: [1, 2, 3], maximum: 6 });
    assert.deepEqual(probe([[-0, 0, 0], [0, 0, 0]], [1, 0, 0]).point, [-0, 0, 0]);
  });

  it("covers a vertex that rounding hides behind the winner", () => {
    // The last vertex reaches 3 * 2^-51 beyond the others, less than the sum -25 resolves.
    const { maximum } = probe([[12, -2, 0], [7, 1, 0], [3, 4, 0], [3 - 2 ** -51, 4, 0]], [-3, -4, 0]);
    // Of -36 + 8, -21 - 4 and -9 - 16 the greatest is -25, and the hidden vertex lies just above it.
    assert.ok(maximum > -25 && maximum <= -25 + 2 ** -48, `${maximum}`);
  });
});
