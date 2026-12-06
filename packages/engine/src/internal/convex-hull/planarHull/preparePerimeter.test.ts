import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePerimeter } from "./preparePerimeter";

describe("preparePerimeter", () => {
  const perimeter = preparePerimeter("x", "z");

  test("measures the hull, ignoring interior points and input order", () => {
    const points = [
      { x: 0.5, z: 0.5 },
      { x: 1, z: 1 },
      { x: 0, z: 0 },
      { x: 0, z: 1 },
      { x: 1, z: 0 },
    ];
    assert.equal(perimeter(points), 4);
  });

  test("counts a collinear set's extremes twice", () => {
    assert.equal(perimeter([{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 3, z: 0 }]), 6);
  });

  test("is zero for one point", () => {
    assert.equal(perimeter([{ x: 2, z: 7 }]), 0);
  });
});
