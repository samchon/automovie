import type { IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formationSlotPosition } from "./formationSlotPosition";

const FORMATION: IAutoMovieFormationPlacement = {
  id: "unit",
  count: 2,
  layout: { kind: "line", files: 2, ranks: 1, spacing: { lateral: 2, depth: 1 } },
  seed: 1,
  anchor: { x: 5, y: 1, z: 0 },
  facingDeg: 0,
};

describe("formationSlotPosition", () => {
  test("places a slot at the anchor height without ground", () => {
    assert.deepEqual(formationSlotPosition(FORMATION, 0), { x: 4, y: 1, z: 0 });
    assert.deepEqual(formationSlotPosition({ ...FORMATION, ground: [] }, 1), {
      x: 6,
      y: 1,
      z: 0,
    });
  });

  test("refuses a slot outside the formation", () => {
    assert.throws(
      () => formationSlotPosition(FORMATION, 2),
      new RangeError('Formation "unit" slot 2 is outside 0..1.'),
    );
  });
});
