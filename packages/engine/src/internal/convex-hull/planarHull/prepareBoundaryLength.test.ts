import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBoundaryLength } from "./prepareBoundaryLength";

describe("prepareBoundaryLength", () => {
  const length = prepareBoundaryLength(0, 1);

  test("closes the outline from the last vertex to the first", () => {
    // A 3-4-5 right triangle.
    assert.equal(length([[0, 0], [3, 0], [3, 4]] as unknown as Record<0 | 1, number>[]), 12);
  });

  test("counts a segment there and back", () => {
    assert.equal(length([{ 0: 0, 1: 0 }, { 0: 0, 1: 2 }]), 4);
  });

  test("is zero for an empty outline or one point", () => {
    assert.equal(length([]), 0);
    assert.equal(length([{ 0: 5, 1: 5 }]), 0);
  });
});
