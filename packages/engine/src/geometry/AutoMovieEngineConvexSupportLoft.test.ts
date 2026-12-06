import { AutoMovieEngineConvexSupportLoft as Loft } from "@automovie/engine";
import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("convex support loft", () => {
  test("realizes an open four-plane prism with zero events", () => {
    const result = Loft.realize(prism());
    assert.equal((result.mesh.indices?.length ?? 0) / 3, 8);
    assert.equal(result.mesh.physicalVertices?.sources.length, 8);
    assert.equal(result.intervals, 1);
    assert.equal(result.events, 0);
    for (const [axis, min, max] of [[0, -1, 2], [1, 1, 4], [2, -1, 1]] as const) {
      const positions = result.mesh.positions.filter((_, index) => index % 3 === axis);
      assert.ok(Math.abs(Math.min(...positions) - min) <= 1e-12);
      assert.ok(Math.abs(Math.max(...positions) - max) <= 1e-12);
    }
  });

  test("rejects invalid controls and refuses a valid exhausted vertex budget", () => {
    for (const controls of [
      { tolerance: 0 }, { tolerance: -1 },
      { minimumDirectionSine: 0 }, { minimumDirectionSine: 1 },
      { maxPlanes: 0 }, { maxPlanes: -1 },
      { maxCells: 0 }, { maxCells: -1 },
      { maxVertices: 0 }, { maxVertices: -1 },
      { maxEvents: -1 },
    ] satisfies readonly Partial<IAutoMovieRealizeConvexSupportLoft.IControls>[]) {
      const input = { ...prism(), ...controls };
      assert.equal(Loft.isValidControls(input), false);
      assert.throws(() => Loft.realize(input), /invalid-support-loft:/);
    }
    assert.throws(
      () => Loft.realize({ ...prism(), maxVertices: 7 }),
      /support-vertex-budget-exhausted: no partial mesh transferred/,
    );
  });
});

function prism(): IAutoMovieRealizeConvexSupportLoft.IInput {
  return {
    loft: {
      planes: [
        { id: "right", normal: [1, 0] },
        { id: "front", normal: [0, 1] },
        { id: "left", normal: [-1, 0] },
        { id: "back", normal: [0, -1] },
      ],
      spans: [{
        interval: { lowerY: 1, upperY: 4 },
        offsets: [[2, 2, 2, 2], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]],
      }],
    },
    topologyDomain: "prism",
    tolerance: 1e-6,
    maxPlanes: 4,
    maxEvents: 0,
    maxCells: 4,
    maxVertices: 16,
    minimumDirectionSine: 1e-6,
  };
}
