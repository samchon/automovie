import { AutoMovieEngineMath } from "@automovie/engine";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("wraps angles into the half-open signed degree interval", () => {
  const cases: [number, number][] = [
    [0, 0],
    [90, 90],
    [-180, -180],
    [180, -180],
    [190, -170],
    [-190, 170],
    [540, -180],
  ];
  for (const [input, expected] of cases)
    assert.equal(AutoMovieEngineMath.wrapDegrees(input), expected, `${input}°`);
});
