import type { IAutoMovieFormationLayout, IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localFormationPoint } from "./localFormationPoint";

function placement(
  layout: IAutoMovieFormationLayout,
  count: number,
): IAutoMovieFormationPlacement {
  return {
    id: "unit",
    count,
    layout,
    seed: 7,
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
  };
}

describe("localFormationPoint", () => {
  test("fills a line rank by rank, centred on its files", () => {
    const layout: IAutoMovieFormationLayout = {
      kind: "line",
      files: 3,
      ranks: 2,
      spacing: { lateral: 2, depth: 1.5 },
    };
    const formation = placement(layout, 6);
    // Slot 4 is the second rank's middle file: x = (1 - 1) * 2, z = 1 * 1.5.
    assert.deepEqual(localFormationPoint(formation, 4, layout), { x: 0, z: 1.5 });
    assert.deepEqual(localFormationPoint(formation, 0, layout), { x: -2, z: 0 });
    assert.deepEqual(localFormationPoint(formation, 5, layout), { x: 2, z: 1.5 });
  });

  test("fills a column file by file", () => {
    const layout: IAutoMovieFormationLayout = {
      kind: "column",
      files: 2,
      ranks: 3,
      spacing: { lateral: 1, depth: 2 },
    };
    const formation = placement(layout, 6);
    // Slot 4 is the second file's second rank: x = (1 - 0.5) * 1, z = 1 * 2.
    assert.deepEqual(localFormationPoint(formation, 4, layout), { x: 0.5, z: 2 });
    assert.deepEqual(localFormationPoint(formation, 2, layout), { x: -0.5, z: 4 });
  });

  test("lays a wedge row k with 2k + 1 slots centred on its point", () => {
    const layout: IAutoMovieFormationLayout = {
      kind: "wedge",
      depth: 3,
      spacing: { lateral: 1, depth: 1 },
    };
    const formation = placement(layout, 9);
    assert.deepEqual(localFormationPoint(formation, 0, layout), { x: 0, z: 0 });
    // Row 1 holds slots 1, 2, 3 at columns -1, 0, 1.
    assert.deepEqual(localFormationPoint(formation, 1, layout), { x: -1, z: 1 });
    assert.deepEqual(localFormationPoint(formation, 3, layout), { x: 1, z: 1 });
    // Row 2 starts at slot 4, column -2.
    assert.deepEqual(localFormationPoint(formation, 4, layout), { x: -2, z: 2 });
  });

  test("spreads an arc evenly over its angle and centres a lone member", () => {
    const layout: IAutoMovieFormationLayout = { kind: "arc", radius: 10, arcDegrees: 180 };
    const three = placement(layout, 3);
    const left = localFormationPoint(three, 0, layout);
    assert.ok(Math.abs(left.x + 10) < 1e-12 && Math.abs(left.z) < 1e-12);
    assert.deepEqual(localFormationPoint(three, 1, layout), { x: 0, z: 10 });
    assert.deepEqual(localFormationPoint(placement(layout, 1), 0, layout), { x: 0, z: 10 });
  });

  test("keeps a scatter member inside its radius, the same on every call", () => {
    const layout: IAutoMovieFormationLayout = { kind: "scatter", radius: 4, seed: 11 };
    const formation = placement(layout, 50);
    for (let slot: number = 0; slot < 50; ++slot) {
      const point = localFormationPoint(formation, slot, layout);
      assert.ok(Math.hypot(point.x, point.z) <= 4);
      assert.deepEqual(localFormationPoint(formation, slot, layout), point);
    }
  });
});
