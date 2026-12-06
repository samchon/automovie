import type { IAutoMovieCurveBoundary64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { freezeCurveBoundary } from "./freezeCurveBoundary";

describe("freezeCurveBoundary", () => {
  test("returns a deeply frozen copy and leaves the source mutable", () => {
    const span = [
      [1, 0, 0],
      [1, 1, 0],
      [-1, 1, 0],
      [-1, 0, 0],
    ] as IAutoMovieCurveBoundary64["fullJ"][number];
    const source: IAutoMovieCurveBoundary64 = {
      id: "neck",
      section: {
        type: "cubicBezier",
        name: "neck",
        closed: true,
        unit: "mm",
        phaseUnit: "turn",
        phaseIntervals: [1],
        spans: [span],
      },
      fullJ: [span],
      longitudinalUnit: "mm",
      longitudinalAxis: [0, 0, 1],
    };
    const frozen = freezeCurveBoundary(source);
    assert.deepEqual(frozen, source);
    for (const value of [
      frozen,
      frozen.section,
      frozen.section.spans,
      frozen.section.spans[0],
      frozen.section.spans[0]![0],
      frozen.section.phaseIntervals,
      frozen.fullJ,
      frozen.fullJ[0]![3],
      frozen.longitudinalAxis,
    ])
      assert.equal(Object.isFrozen(value), true);
    assert.equal(Object.isFrozen(source.section.spans[0]![0]), false);
    assert.notEqual(frozen.section.spans[0], span);
  });
});
