import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";

describe("readXpbdArticulationPointChange", () => {
  test("reads a spatial change's linear part plus its angular part crossed with the point", () => {
    // (0, 0, 1) x (2, 0, 0) = (0, 2, 0)
    const change = readXpbdArticulationPointChange([0, 0, 1, 0.5, 0, -1], { x: 2, y: 0, z: 0 });
    assert.deepEqual(change, { x: 0.5, y: 2, z: -1 });
  });
});
