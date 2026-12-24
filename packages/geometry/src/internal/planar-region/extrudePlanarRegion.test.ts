import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { extrudePlanarRegion } from "./extrudePlanarRegion";
import { subtractPlanarRegions } from "./subtractPlanarRegions";

describe("extrudePlanarRegion", () => {
  test("requires positive extrusion depth and publishes finite geometry at valid depth", () => {
    const outer = square(0, 4);
    for (const depth of [-1, 0, -Infinity]) {
      const rejected = extrudePlanarRegion({ outer, depth });
      assert.ok(!rejected.success);
      assert.equal(rejected.value, null);
      assert.equal(rejected.errors[0]?.path, "$input.depth");
      assert.match(rejected.errors[0]!.reason, /polygon extrusion depth must be > 0/);
    }
    const completed = extrudePlanarRegion({ outer, depth: 0.2 });
    assert.ok(completed.success);
    const prism = completed.value;
    assert.ok(prism.positions.length > 0 && prism.positions.every(Number.isFinite));
  });

  test("cuts a door, a round window and two joined windows through a gable wall", () => {
    const sides: number = 24;
    const rectangle = (x: number, y: number, width: number, height: number): IAutoMovieVector2[] => [
      p(x, y), p(x + width, y), p(x + width, y + height), p(x, y + height),
    ];
    const round: IAutoMovieVector2[] = Array.from({ length: sides }, (_: unknown, i: number): IAutoMovieVector2 =>
      p(3 + 0.5 * Math.cos((2 * Math.PI * i) / sides), 3.5 + 0.5 * Math.sin((2 * Math.PI * i) / sides)));
    const depth: number = 0.2;
    const parts = subtractPlanarRegions(
      { outer: [p(0, 0), p(6, 0), p(6, 3), p(3, 5), p(0, 3)] },
      [rectangle(0.5, 0, 1, 2), round, rectangle(3, 1, 1, 1), rectangle(4, 1, 1, 1)].map((outer: IAutoMovieVector2[]): { outer: IAutoMovieVector2[] } => ({ outer })),
    );
    assert.ok(parts.success);
    assert.equal(parts.value.length, 1);
    const wall = extrudePlanarRegion({ ...parts.value[0]!, depth });
    assert.ok(wall.success);
    const topology = inspectMeshTopology(wall.value);
    const area: number = 6 * 3 + 6 - 2 - 2 - (sides / 2) * 0.25 * Math.sin((2 * Math.PI) / sides);
    assert.ok(topology.watertight && Math.abs(topology.volume - area * depth) <= 1e-12);
  });

  test("extrudes side UVs that run the outer perimeter in metres from an open seam", () => {
    const completed = extrudePlanarRegion({ outer: [p(0, 0), p(3, 0), p(3, 1), p(0, 1)], depth: 0.2 });
    assert.ok(completed.success);
    const prism = completed.value;
    const uvs: number[] = Array.from(prism.uvs!);
    assert.equal(uvs.length, (prism.positions.length / 3) * 2);
    // The perimeter is 3 + 1 + 3 + 1 m; the side ring opens at vertex 8 and closes at vertex 23.
    assert.ok(Math.abs(Math.max(...uvs.filter((_: number, i: number): boolean => i % 2 === 0)) - 8) <= 1e-9);
    assert.ok(Math.abs(uvs[8 * 2]!) <= 1e-9 && Math.abs(uvs[23 * 2]! - 8) <= 1e-9);
  });
});

function p(x: number, y: number): IAutoMovieVector2 {
  return { x, y };
}

function square(low: number, high: number): IAutoMovieVector2[] {
  return [p(low, low), p(high, low), p(high, high), p(low, high)];
}
