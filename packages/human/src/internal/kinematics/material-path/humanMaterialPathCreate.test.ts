import type { IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../path-runs/humanPathRunsIdentity";
import { humanMaterialPathCreate } from "./humanMaterialPathCreate";

/** A path whose origin runs along x as the station's square, with fixed axes. */
function frame(station: number): IAutoMovieLoftSectionFrame {
  return { origin: [station * station, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };
}
const ZERO: IAutoMovieLoftSectionFrame = { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] };
const AXIS: IAutoMovieViewAxis.IAxis = {
  at: frame,
  jet: (station: number): IAutoMovieViewAxisJet.IJet | null =>
    station > 100
      ? null
      : {
          value: frame(station),
          first: { ...ZERO, origin: [2 * station, 0, 0] },
          second: { ...ZERO, origin: [2, 0, 0] },
        },
};

/** m(s) = 3 s + s^2. */
const MAP: AutoMovieHumanPathRuns.IMap = Object.assign((s: number): number => 3 * s + s * s, {
  jet: (s: number): [number, number, number] => [3 * s + s * s, 3 + 2 * s, 2],
});

describe("humanMaterialPathCreate", () => {
  test("returns the given path itself under the shared identity map", () => {
    assert.strictEqual(humanMaterialPathCreate(AXIS, humanPathRunsIdentity), AXIS);
  });

  test("reads the path at the mapped station", () => {
    assert.deepEqual(humanMaterialPathCreate(AXIS, MAP).at(1), frame(4));
  });

  test("composes the jet by the chain rule to second order", () => {
    // G(s) = (3 s + s^2)^2: G'(1) = 2 * 4 * 5 = 40 and G''(1) = 2 * 5^2 + 2 * 4 * 2 = 66.
    const jet: IAutoMovieViewAxisJet.IJet | null = humanMaterialPathCreate(AXIS, MAP).jet!(1);
    assert.ok(jet !== null);
    assert.deepEqual(jet.value, frame(4));
    assert.deepEqual(jet.first.origin, [40, 0, 0]);
    assert.deepEqual(jet.second.origin, [66, 0, 0]);
    assert.deepEqual([...jet.first.u, ...jet.first.v, ...jet.second.u, ...jet.second.v].map(Math.abs), new Array<number>(12).fill(0));
  });

  test("keeps a missing base jet missing and a null base reading null", () => {
    assert.equal("jet" in humanMaterialPathCreate({ at: frame }, MAP), false);
    // m(9) = 108 lies past the base's readable stations.
    assert.equal(humanMaterialPathCreate(AXIS, MAP).jet!(9), null);
  });

  test("refuses a map whose slope is not positive at the read station", () => {
    const flat: AutoMovieHumanPathRuns.IMap = Object.assign((s: number): number => s, {
      jet: (s: number): [number, number, number] => [s, 0, 0],
    });
    assert.throws(() => humanMaterialPathCreate(AXIS, flat).jet!(1), /does not rise at station 1/);
  });
});
