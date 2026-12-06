import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalHullTriangle } from "./createPhysicalHullTriangle";

describe("createPhysicalHullTriangle", () => {
  const points = [
    { x: 0, y: 0, z: 2 },
    { x: 1, y: 0, z: 2 },
    { x: 0, y: 1, z: 2 },
    { x: 2, y: 0, z: 2 },
  ];

  test("takes the right-hand normal and the plane offset", () => {
    assert.deepEqual(createPhysicalHullTriangle(points, 0, 1, 2), {
      corners: [0, 1, 2],
      normal: [0, 0, 1],
      offset: 2,
      neighbours: [null, null, null],
      sides: [0, 0, 0],
      outside: [],
      alive: true,
    });
    assert.deepEqual(createPhysicalHullTriangle(points, 0, 2, 1).normal, [0, 0, -1]);
  });

  test("gives collinear corners a zero normal", () => {
    assert.deepEqual(createPhysicalHullTriangle(points, 0, 1, 3).normal, [0, 0, 0]);
  });
});
