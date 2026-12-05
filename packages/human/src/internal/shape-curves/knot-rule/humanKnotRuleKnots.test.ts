import type { AutoMovieHumanKnotRule } from "../../../generation/AutoMovieHumanKnotRule";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanKnotRuleKnots } from "./humanKnotRuleKnots";

describe("humanKnotRuleKnots", () => {
  const input = (overrides: Partial<AutoMovieHumanKnotRule.IInput>): AutoMovieHumanKnotRule.IInput => ({
    runs: [0, 100],
    sites: [],
    outlines: [],
    reach: (): number => 10,
    share: 0.5,
    step: 1,
    ...overrides,
  });
  const stations = (knots: AutoMovieHumanKnotRule.IKnot[]): number[] =>
    knots.map((knot: AutoMovieHumanKnotRule.IKnot): number => knot.station);

  test("places a maximum and a minimum of the outlines by their difference's sign change", () => {
    const knots: AutoMovieHumanKnotRule.IKnot[] = humanKnotRuleKnots(
      input({ outlines: [(s: number): number => -((s - 30.3) ** 2), (s: number): number => (s - 60.7) ** 2] }),
    );
    assert.deepEqual(
      knots.map((knot: AutoMovieHumanKnotRule.IKnot): string => knot.basis),
      ["run", "extremum", "extremum", "run"],
    );
    assert.ok(Math.abs(knots[1]!.station - 30.3) < 1e-6);
    assert.ok(Math.abs(knots[2]!.station - 60.7) < 1e-6);
  });

  test("keeps every run end and site, and drops an extremum nearer a kept knot than the share of the reach", () => {
    // The least distance is 0.5 x 10 = 5 mm: the site at 33 takes the place of the extremum at 30.3.
    const knots: AutoMovieHumanKnotRule.IKnot[] = humanKnotRuleKnots(
      input({
        runs: [0, 2, 100],
        sites: [1, 33],
        outlines: [(s: number): number => -((s - 30.3) ** 2), (s: number): number => (s - 60.7) ** 2],
      }),
    );
    assert.deepEqual(
      knots.map((knot: AutoMovieHumanKnotRule.IKnot): [number, string] => [Math.round(knot.station * 10) / 10, knot.basis]),
      [
        [0, "run"],
        [1, "site"],
        [2, "run"],
        [33, "site"],
        [60.7, "extremum"],
        [100, "run"],
      ],
    );
  });

  test("thins the extrema in station order against every knot kept before them", () => {
    // sin's extrema stand pi apart; with 4 mm between knots every other one is kept, from the first that clears the run end.
    const knots: AutoMovieHumanKnotRule.IKnot[] = humanKnotRuleKnots(
      input({ runs: [-10, 20], outlines: [Math.sin], reach: (): number => 2, share: 2, step: 0.1 }),
    );
    const expected: number[] = [-10, (-3 * Math.PI) / 2, Math.PI / 2, (5 * Math.PI) / 2, (9 * Math.PI) / 2, 20];
    assert.equal(knots.length, expected.length);
    stations(knots).forEach((station: number, k: number): void => assert.ok(Math.abs(station - expected[k]!) < 1e-6));
  });

  test("takes a site on a run end once, as the run end", () => {
    assert.deepEqual(humanKnotRuleKnots(input({ sites: [100, 0] })), [
      { station: 0, basis: "run" },
      { station: 100, basis: "run" },
    ]);
  });

  test("refuses fewer than two or unordered run ends, a nonpositive share or step and a site outside the runs", () => {
    assert.throws(() => humanKnotRuleKnots(input({ runs: [5] })), /at least two, increasing/);
    assert.throws(() => humanKnotRuleKnots(input({ runs: [0, 0, 100] })), /at least two, increasing/);
    assert.throws(() => humanKnotRuleKnots(input({ share: 0 })), /share and the step must be positive/);
    assert.throws(() => humanKnotRuleKnots(input({ step: -1 })), /share and the step must be positive/);
    assert.throws(() => humanKnotRuleKnots(input({ sites: [100.5] })), /a site lies outside the runs/);
  });

  test("refuses a reach that is not positive where a knot stands", () => {
    assert.throws(
      () => humanKnotRuleKnots(input({ reach: (s: number): number => (s > 50 ? 0 : 10) })),
      /the reach at 100 mm is not positive/,
    );
  });
});
