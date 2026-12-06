import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { joinSockBoxes } from "./joinSockBoxes";

describe("joinSockBoxes", () => {
  test("bounds disjoint boxes and the gap between them", () => {
    assert.deepEqual(
      joinSockBoxes([
        { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
        { min: { x: 3, y: -2, z: 0.5 }, max: { x: 4, y: -1, z: 2 } },
      ]),
      { min: { x: 0, y: -2, z: 0 }, max: { x: 4, y: 1, z: 2 } },
    );
  });

  test("returns a box that already holds the others unchanged", () => {
    assert.deepEqual(
      joinSockBoxes([
        { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
        { min: { x: 0, y: 0, z: 0 }, max: { x: 0.5, y: 0.5, z: 0.5 } },
      ]),
      { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
    );
  });
});
