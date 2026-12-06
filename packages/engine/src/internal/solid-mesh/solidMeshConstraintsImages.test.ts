import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshConstraintsImages } from "./solidMeshConstraintsImages";

describe("solidMeshConstraintsImages", () => {
  test("reads only the identity image without a period", () => {
    assert.deepEqual(solidMeshConstraintsImages(9, 0, 2, undefined), [0]);
  });

  test("reads the periodic images around the one nearest the span's middle", () => {
    assert.deepEqual(solidMeshConstraintsImages(9, 0, 2, 10), [-2, -1, 0]);
    assert.deepEqual(solidMeshConstraintsImages(1, 21, 21, 10), [1, 2, 3]);
  });
});
