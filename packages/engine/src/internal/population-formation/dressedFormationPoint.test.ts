import type { IAutoMovieFormationLayoutLine, IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dressedFormationPoint } from "./dressedFormationPoint";

function line(dressing?: IAutoMovieFormationLayoutLine["dressing"]): IAutoMovieFormationLayoutLine {
  return {
    kind: "line",
    files: 4,
    ranks: 4,
    spacing: { lateral: 1, depth: 1 },
    ...(dressing === undefined ? {} : { dressing }),
  };
}

const FORMATION: IAutoMovieFormationPlacement = {
  id: "unit",
  count: 16,
  layout: line(),
  seed: 3,
  anchor: { x: 0, y: 0, z: 0 },
  facingDeg: 0,
};

describe("dressedFormationPoint", () => {
  test("returns the exact point without dressing", () => {
    const point = { x: 1.25, z: -2 };
    assert.equal(dressedFormationPoint(FORMATION, 5, line(), point), point);
  });

  test("moves by ratio times tolerance when ratios are given", () => {
    const layout = line({ lateral: 0.2, depth: 0.1 });
    assert.deepEqual(
      dressedFormationPoint(FORMATION, 5, layout, { x: 1, z: 2 }, { lateral: -1, depth: 0.5 }),
      { x: 1 - 0.2, z: 2 + 0.05 },
    );
  });

  test("keeps a zero tolerance exact and every seeded deviation within its bound", () => {
    const layout = line({ lateral: 0.3, depth: 0 });
    for (let slot: number = 0; slot < 16; ++slot) {
      const dressed = dressedFormationPoint(FORMATION, slot, layout, { x: 0, z: 0 });
      assert.ok(Math.abs(dressed.x) <= 0.3);
      assert.equal(dressed.z, 0);
      assert.deepEqual(dressedFormationPoint(FORMATION, slot, layout, { x: 0, z: 0 }), dressed);
    }
  });
});
