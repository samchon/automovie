import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { extrudePlanarRegion } from "./extrudePlanarRegion";

describe("extrudePlanarRegion", () => {
  test("requires positive extrusion depth and publishes finite geometry at valid depth", () => {
    const outer = square(0, 4);
    for (const depth of [-1, 0, -Infinity])
      assert.throws(() => extrudePlanarRegion({ outer, depth }), /polygon extrusion depth must be > 0/);
    const prism = extrudePlanarRegion({ outer, depth: 0.2 });
    assert.ok(prism.positions.length > 0 && prism.positions.every(Number.isFinite));
  });

  test("extrudes side UVs that run the outer perimeter in metres from an open seam", () => {
    const prism = extrudePlanarRegion({ outer: [p(0, 0), p(3, 0), p(3, 1), p(0, 1)], depth: 0.2 });
    const uvs: number[] = prism.uvs!;
    assert.equal(uvs.length, (prism.positions.length / 3) * 2);
    // The perimeter is 3 + 1 + 3 + 1 m; the side ring opens at vertex 8 and closes at vertex 23.
    assert.ok(Math.abs(Math.max(...uvs.filter((_: number, i: number): boolean => i % 2 === 0)) - 8) <= 1e-9);
    assert.ok(Math.abs(uvs[8 * 2]!) <= 1e-9 && Math.abs(uvs[23 * 2]! - 8) <= 1e-9);
  });
});

function p(x: number, y: number): IAutoMovieProfilePoint {
  return { x, y };
}

function square(low: number, high: number): IAutoMovieProfilePoint[] {
  return [p(low, low), p(high, low), p(high, high), p(low, high)];
}
