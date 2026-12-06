import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encloseSockPoints } from "./encloseSockPoints";

describe("encloseSockPoints", () => {
  test("bounds each axis by its own extreme points", () => {
    assert.deepEqual(
      encloseSockPoints([
        { x: 1, y: -2, z: 0.5 },
        { x: -3, y: 4, z: 0.25 },
        { x: 2, y: 0, z: -1 },
      ]),
      { min: { x: -3, y: -2, z: -1 }, max: { x: 2, y: 4, z: 0.5 } },
    );
  });

  test("closes a single point to a box of no extent", () => {
    assert.deepEqual(encloseSockPoints([{ x: 0.1, y: 0.2, z: 0.3 }]), {
      min: { x: 0.1, y: 0.2, z: 0.3 },
      max: { x: 0.1, y: 0.2, z: 0.3 },
    });
  });
});
