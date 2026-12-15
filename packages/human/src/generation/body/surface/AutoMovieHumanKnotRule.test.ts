import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanKnotRule } from "./AutoMovieHumanKnotRule";

type Input = AutoMovieHumanKnotRule.IInput;

const BASE: Input = {
  runs: [0, 120, 300],
  sites: [],
  outlines: [],
  reach: (): number => 40,
  share: 0.25,
  step: 1,
};

/**
 * The station knots of a family.
 *
 * Scenarios:
 *
 * 1. Run ends and sites are always knots; each interior extremum of each
 *    outline adds one at its own station.
 * 2. An extremum nearer a kept knot than the form's scale is left out, the
 *    scale read where the extremum stands.
 * 3. Run ends that are too few or not increasing, a site outside the runs, a
 *    share or step that is not positive and a reach that is not positive are
 *    refused.
 */
describe("AutoMovieHumanKnotRule", (): void => {
  test("keeps run ends and sites and adds each outline's extrema", (): void => {
    const belly = (s: number): number => 30 - ((s - 57.3) * (s - 57.3)) / 100;
    const waist = (s: number): number => 20 + ((s - 211.7) * (s - 211.7)) / 300;
    const knots = AutoMovieHumanKnotRule.knots({ ...BASE, sites: [180, 15], outlines: [belly, waist] });
    assert.deepEqual(knots.map((k) => k.basis), ["run", "site", "extremum", "run", "site", "extremum", "run"]);
    assert.ok(nclose(knots[2]!.station, 57.3, 1e-6) && nclose(knots[5]!.station, 211.7, 1e-6));
    assert.deepEqual([knots[1]!.station, knots[4]!.station], [15, 180]);
  });

  test("thins extrema at the form's scale", (): void => {
    // The belly's top stands 6 mm past the run end at 120: kept under a 4 mm scale, left out under a 40 mm one.
    const belly = (s: number): number => 30 - ((s - 126) * (s - 126)) / 100;
    const near = AutoMovieHumanKnotRule.knots({ ...BASE, outlines: [belly] });
    assert.deepEqual(near.map((k) => k.station), [0, 120, 300]);
    const fine = AutoMovieHumanKnotRule.knots({ ...BASE, outlines: [belly], reach: (): number => 4 });
    assert.equal(fine.length, 4);
    // A site is kept whatever stands beside it.
    const crowded = AutoMovieHumanKnotRule.knots({ ...BASE, sites: [121] });
    assert.deepEqual(crowded.map((k) => k.station), [0, 120, 121, 300]);
  });

  test("refuses what it cannot place", (): void => {
    const cases: [Partial<Input>, RegExp][] = [
      [{ runs: [0] }, /at least two, increasing/u],
      [{ runs: [0, 50, 50] }, /at least two, increasing/u],
      [{ sites: [400] }, /outside the runs/u],
      [{ share: 0 }, /must be positive/u],
      [{ step: -1 }, /must be positive/u],
      [{ reach: (): number => 0 }, /not positive/u],
    ];
    for (const [change, message] of cases) assert.throws(() => AutoMovieHumanKnotRule.knots({ ...BASE, ...change }), message);
  });
});
