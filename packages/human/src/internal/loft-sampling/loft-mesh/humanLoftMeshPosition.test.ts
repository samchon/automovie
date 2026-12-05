import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshPosition } from "./humanLoftMeshPosition";

describe("humanLoftMeshPosition", () => {
  test("reads the indexed vertex's three coordinates", () => {
    const context = { positions: [0, 1, 2, 3, 4, 5, 6, 7, 8], indices: [], groups: [] };
    assert.deepEqual(humanLoftMeshPosition(context, 0), [0, 1, 2]);
    assert.deepEqual(humanLoftMeshPosition(context, 2), [6, 7, 8]);
  });
});
