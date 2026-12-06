import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleFoot } from "./solidCycleFoot";

describe("solidCycleFoot", () => {
  const square = { chart: [[0, 0], [2, 0], [2, 2], [0, 2]] as [number, number][] };
  test("finds the nearest chord, the foot's share along it and the distance", () => {
    assert.deepEqual(solidCycleFoot(square, 1, -1, undefined), { segment: 0, share: 0.5, distance: 1 });
    assert.deepEqual(solidCycleFoot(square, 3, 1, undefined), { segment: 1, share: 0.5, distance: 1 });
    assert.deepEqual(solidCycleFoot(square, -3, -4, undefined), { segment: 0, share: 0, distance: 5 });
  });

  test("measures a periodic phase at its nearest image", () => {
    assert.deepEqual(solidCycleFoot(square, 1, -1 + 10, 10), { segment: 0, share: 0.5, distance: 1 });
  });

  test("reads an empty chart as infinitely far", () => {
    assert.deepEqual(solidCycleFoot({ chart: [] }, 0, 0, undefined), { segment: 0, share: 0, distance: Infinity });
  });
});
