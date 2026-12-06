import type { IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertFormationSlot } from "./assertFormationSlot";

const FORMATION: IAutoMovieFormationPlacement = {
  id: "unit",
  count: 3,
  layout: { kind: "arc", radius: 1, arcDegrees: 90 },
  seed: 1,
  anchor: { x: 0, y: 0, z: 0 },
  facingDeg: 0,
};

describe("assertFormationSlot", () => {
  test("admits every slot of [0, count) and refuses either side", () => {
    for (const slot of [0, 1, 2]) assertFormationSlot(FORMATION, slot);
    for (const slot of [-1, 3])
      assert.throws(
        () => assertFormationSlot(FORMATION, slot),
        new RangeError(`Formation "unit" slot ${slot} is outside 0..2.`),
      );
  });
});
