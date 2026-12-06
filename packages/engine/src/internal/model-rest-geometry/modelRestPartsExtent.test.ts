import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { modelRestPartsExtent } from "./modelRestPartsExtent";

describe("modelRestPartsExtent", (): void => {
  test("bounds every placed vertex of every part", (): void => {
    assert.deepEqual(
      modelRestPartsExtent([
        { points: [{ x: -1, y: 0, z: 2 }, { x: 3, y: 1, z: 0 }], indices: null, mirrored: false },
        { points: [{ x: 0, y: -2, z: 5 }], indices: null, mirrored: true },
      ]),
      { min: { x: -1, y: -2, z: 0 }, max: { x: 3, y: 1, z: 5 } },
    );
  });

  test("returns null when no part has a vertex", (): void => {
    assert.equal(modelRestPartsExtent([]), null);
    assert.equal(modelRestPartsExtent([{ points: [], indices: null, mirrored: false }]), null);
  });
});
