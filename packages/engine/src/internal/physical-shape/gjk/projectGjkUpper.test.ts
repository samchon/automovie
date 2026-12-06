import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { projectGjkUpper } from "./projectGjkUpper";

describe("projectGjkUpper", () => {
  it("equals an exact projection", () => {
    const direction = { x: 2, y: -3, z: 0.5 };
    assert.equal(projectGjkUpper(1, 2, 4, direction, 2, -6, 2), -2);
  });

  it("bounds an inexact projection from above by one directed step", () => {
    const a: number = 1 + 2 ** -30;
    const upper: number = projectGjkUpper(a, 0, 0, { x: a, y: 0, z: 0 }, a * a, 0, 0);
    assert.equal(upper, 1 + 2 ** -29 + Number.EPSILON);
  });
});
