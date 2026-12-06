import type { IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBlockPoint } from "./prepareBlockPoint";

const FORMATION: IAutoMovieFormationPlacement = {
  id: "unit",
  count: 5,
  layout: { kind: "line", files: 1, ranks: 1, spacing: { lateral: 1, depth: 1 } },
  seed: 1,
  anchor: { x: 0, y: 0, z: 0 },
  facingDeg: 0,
};

describe("prepareBlockPoint", () => {
  test("lays each block's slots by its own layout, offset and facing", () => {
    const point = prepareBlockPoint(FORMATION, [
      {
        count: 2,
        layout: { kind: "line", files: 2, ranks: 1, spacing: { lateral: 2, depth: 1 } },
      },
      {
        count: 3,
        layout: { kind: "line", files: 3, ranks: 1, spacing: { lateral: 1, depth: 1 } },
        offset: { lateral: 10, depth: 20 },
        facing: 180,
      },
    ]);
    // Block 0: two files 2 m apart, centred.
    assert.deepEqual(point(0), { x: -1, z: 0 });
    assert.deepEqual(point(1), { x: 1, z: 0 });
    // Block 1, slot 2 is its first file at local x = -1, turned 180 degrees.
    const first = point(2);
    assert.ok(Math.abs(first.x - 11) < 1e-12 && Math.abs(first.z - 20) < 1e-12);
    const last = point(4);
    assert.ok(Math.abs(last.x - 9) < 1e-12 && Math.abs(last.z - 20) < 1e-12);
  });
});
