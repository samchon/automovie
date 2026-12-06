import type { IAutoMovieConstructionSeedTrace } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { emitConstructionSeedTrace } from "./emitConstructionSeedTrace";

describe("emitConstructionSeedTrace", () => {
  const event: IAutoMovieConstructionSeedTrace.IEvent = {
    kind: "iteration",
    phase: 1.5,
    start: null,
    chart: [1, 2, 3],
    gap: 0.25,
    iteration: 4,
    reason: "accepted-step",
  };

  test("hands the sink an equal event with its own chart", () => {
    const seen: IAutoMovieConstructionSeedTrace.IEvent[] = [];
    emitConstructionSeedTrace((e) => seen.push(e), event);
    assert.deepEqual(seen, [event]);
    assert.notEqual(seen[0]!.chart, event.chart);
  });

  test("does nothing without a sink", () => {
    emitConstructionSeedTrace(undefined, event);
  });
});
