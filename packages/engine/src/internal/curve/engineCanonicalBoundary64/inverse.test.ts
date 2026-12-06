import type { IAutoMovieCanonicalBoundaryPhase64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverse } from "./inverse";
import { phase } from "./phase";

describe("inverse", () => {
  const decreasing = (local: number): IAutoMovieCanonicalBoundaryPhase64 =>
    phase(1, 0, local);
  const increasing = (local: number): IAutoMovieCanonicalBoundaryPhase64 =>
    phase(0, 1, local);
  const anchorsOf = (
    forward: (local: number) => IAutoMovieCanonicalBoundaryPhase64,
    locals: number[],
  ) => locals.map((local: number) => ({ local, phase: forward(local) }));

  test("returns an authored anchor and bisects a foreign phase", () => {
    const anchors = anchorsOf(decreasing, [0, 0.25, 1]);
    assert.equal(
      inverse(decreasing, { value: 0.75, key: "d:3p-2" }, anchors),
      0.25,
    );
    // 1 - 0.75 = 0.25 is hit exactly by bisection.
    assert.equal(
      inverse(decreasing, { value: 0.25, key: "d:1p-2" }, anchors),
      0.75,
    );
  });
  test("returns the interior bracketing local of an unattainable phase", () => {
    // 2^-1075 lies strictly between phase(0) and phase(2^-1074).
    assert.equal(
      inverse(
        increasing,
        { value: 0, key: "d:1p-1075" },
        anchorsOf(increasing, [0, 1]),
      ),
      Number.MIN_VALUE,
    );
  });
  test("refuses incomplete, inconsistent and outside anchors", () => {
    assert.throws(
      () => inverse(increasing, increasing(0.5), anchorsOf(increasing, [0, 0.5])),
      /complete local anchors/,
    );
    assert.throws(
      () =>
        inverse(increasing, increasing(0.5), [
          { local: 0, phase: increasing(0) },
          { local: 1, phase: increasing(0.5) },
        ]),
      /disagrees with its forward map/,
    );
    const inner = (local: number): IAutoMovieCanonicalBoundaryPhase64 =>
      phase(0.25, 0.75, local);
    assert.throws(
      () =>
        inverse(inner, { value: 0.875, key: "d:7p-3" }, anchorsOf(inner, [0, 1])),
      /outside its anchors/,
    );
    assert.throws(
      () =>
        inverse(increasing, increasing(0.5), [
          { local: 0, phase: increasing(0) },
          { local: 0, phase: increasing(0) },
          { local: 1, phase: increasing(1) },
        ]),
      /strictly directed/,
    );
  });
});
