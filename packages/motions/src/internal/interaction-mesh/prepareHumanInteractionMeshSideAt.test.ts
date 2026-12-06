import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanInteractionMeshSideAt } from "./prepareHumanInteractionMeshSideAt";
import { prepareInteractionMeshPoints } from "./prepareInteractionMeshPoints";

describe("prepareHumanInteractionMeshSideAt", () => {
  test("reads the same point the whole-array reader gives at that index", () => {
    const x: Float64Array = Float64Array.of(1, 2, 3, -4, 5.5, 6, 0, 0.25, -8);
    const all = prepareInteractionMeshPoints(3)(x);
    for (let i: number = 0; i < 3; ++i) assert.deepEqual(prepareHumanInteractionMeshSideAt(i)(x), all[i]);
  });

  test("follows the coordinates it is handed at each read", () => {
    const read = prepareHumanInteractionMeshSideAt(1);
    assert.deepEqual(read(Float64Array.of(0, 0, 0, 1, 2, 3)), { x: 1, y: 2, z: 3 });
    assert.deepEqual(read(Float64Array.of(0, 0, 0, 7, 8, 9)), { x: 7, y: 8, z: 9 });
  });
});
