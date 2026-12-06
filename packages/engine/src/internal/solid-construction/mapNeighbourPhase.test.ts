import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { mapNeighbourPhase } from "./mapNeighbourPhase";

describe("mapNeighbourPhase", () => {
  test("interpolates the neighbour's phase along its shared edge", () => {
    const n = { face: 2, from: [0, 1] as [number, number], to: [4, 3] as [number, number] };
    assert.equal(mapNeighbourPhase(n, 0), 1);
    assert.equal(mapNeighbourPhase(n, 0.25), 1.5);
    assert.equal(mapNeighbourPhase(n, 1), 3);
  });
});
