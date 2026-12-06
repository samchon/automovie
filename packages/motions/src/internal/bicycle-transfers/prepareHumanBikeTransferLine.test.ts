import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BICYCLE_FLOOR_TOLERANCE } from "./BICYCLE_FLOOR_TOLERANCE";
import { prepareHumanBikeTransferLine } from "./prepareHumanBikeTransferLine";

describe("prepareHumanBikeTransferLine", () => {
  const line = { x: 2, z: 5, heading: 0 };
  const sole = (z: number, y: number = 0): IAutoMovieVector3[] => [
    { x: 2.05, y, z },
    { x: 1.95, y: 0, z: z + 0.25 },
  ];

  test("counts a mount sole wholly on the floor past the line", () => {
    const counts = prepareHumanBikeTransferLine(line, true);
    assert.equal(counts(sole(5.01)), true);
    assert.equal(counts(sole(4.9)), false, "one point short of the line");
    assert.equal(counts(sole(4.99 - 0.25)), false);
  });

  test("counts a dismount sole wholly on the floor short of the line", () => {
    const counts = prepareHumanBikeTransferLine(line, false);
    assert.equal(counts(sole(4.5)), true);
    assert.equal(counts(sole(4.9)), false, "one point past the line");
  });

  test("counts a sole on the floor only within the floor tolerance", () => {
    const counts = prepareHumanBikeTransferLine(line, true);
    assert.equal(counts(sole(6, BICYCLE_FLOOR_TOLERANCE)), true);
    assert.equal(counts(sole(6, -BICYCLE_FLOOR_TOLERANCE)), true);
    assert.equal(counts(sole(6, BICYCLE_FLOOR_TOLERANCE * 1.01)), false);
  });

  test("reads past along the trajectory's heading", () => {
    const counts = prepareHumanBikeTransferLine({ ...line, heading: 180 }, true);
    assert.equal(counts(sole(4)), true);
    assert.equal(counts(sole(6)), false);
  });

  test("does not count a sole lying on the line", () => {
    const counts = prepareHumanBikeTransferLine(line, true);
    assert.equal(counts([{ x: 2, y: 0, z: 5 }]), false);
    assert.equal(prepareHumanBikeTransferLine(line, false)([{ x: 2, y: 0, z: 5 }]), false);
  });
});
