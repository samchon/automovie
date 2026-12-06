import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanMaterialPathCreate } from "./humanMaterialPathCreate";
import { humanMaterialPathMap } from "./humanMaterialPathMap";
import { humanPathRunsIdentity } from "../path-runs/humanPathRunsIdentity";

describe("material path frames", () => {
  test("composes station derivatives of the origin and both section axes", () => {
    const read = humanMaterialPathCreate({ at, jet }, QUADRATIC);
    assert.deepEqual(read.at(3).origin, [7, 49, 0]);
    const actual = read.jet?.(2);
    assert(actual);

    // At s = 2, m(s) is zero, m' is six and m'' is two. The origin
    // (t, t², 0) and the rotating axes contribute to both chain-rule terms.
    assert.deepEqual(actual.value.origin, [0, 0, 0]);
    assert.deepEqual(actual.first.origin, [6, 0, 0]);
    assert.deepEqual(actual.second.origin, [2, 72, 0]);
    near(actual.first.u, [0, 6, 0]);
    near(actual.first.v, [-6, 0, 0]);
    near(actual.second.u, [-36, 2, 0]);
    near(actual.second.v, [-2, -36, 0]);
  });

  test("retains the original source for identity and carries missing derivatives", () => {
    const sampled: IAutoMovieViewAxis.IAxis = { at };
    assert.strictEqual(humanMaterialPathCreate(sampled, humanPathRunsIdentity), sampled);
    const moved = humanMaterialPathCreate(sampled, QUADRATIC);
    assert.equal(moved.jet, undefined);
    assert.deepEqual(moved.at(3).origin, [7, 49, 0]);
    const singular = humanMaterialPathCreate({ at, jet: () => null }, QUADRATIC);
    assert.equal(singular.jet?.(3), null);
    assert.throws(
      () => humanMaterialPathCreate({ at, jet }, QUADRATIC).jet?.(-1),
      /map does not rise at station -1/,
    );
  });
});

describe("material path runs", () => {
  test("carries a two-centre path at its length ratio", () => {
    const reference = { centres: [[0, 0, 0], [0, 10, 0]], halves: [] };
    const person = { centres: [[0, 0, 0], [0, 20, 0]], halves: [] };
    const read = humanMaterialPathMap(reference, person);
    assert.deepEqual(read.jet(3), [6, 2, 0]);
    assert.deepEqual(read.jet(10), [20, 2, 0]);
    assert.strictEqual(humanMaterialPathMap(reference, reference), humanPathRunsIdentity);
    assert.throws(
      () => humanMaterialPathMap(reference, { centres: [...person.centres, [0, 30, 0]], halves: [2] }),
      /different centres/,
    );
  });

  test("keeps the host-owned root fixed before the blend window", () => {
    const reference = { centres: [[0, 0, 0], [0, 10, 0]], halves: [] };
    const person = { centres: [[0, 0, 0], [0, 20, 0]], halves: [] };
    const read = humanMaterialPathMap(reference, person, { station: 4, window: 1 });
    assert.deepEqual(read.jet(3), [3, 1, 0]);
    assert(Math.abs(read(10) - 20) <= 1e-12);
    for (const hold of [{ station: 0, window: 1 }, { station: 4, window: -1 }, { station: 10, window: 1 }])
      assert.throws(() => humanMaterialPathMap(reference, person, hold), /held root must end inside/);
  });
});

const QUADRATIC: AutoMovieHumanPathRuns.IMap = Object.assign(
  (s: number): number => s * s + 2 * s - 8,
  { jet: (s: number): [number, number, number] => [s * s + 2 * s - 8, 2 * s + 2, 2] },
);

function at(t: number): IAutoMovieLoftSectionFrame {
  return {
    origin: [t, t * t, 0],
    u: [Math.cos(t), Math.sin(t), 0],
    v: [-Math.sin(t), Math.cos(t), 0],
  };
}

function jet(t: number): IAutoMovieViewAxisJet.IJet {
  const c: number = Math.cos(t);
  const s: number = Math.sin(t);
  return {
    value: at(t),
    first: { origin: [1, 2 * t, 0], u: [-s, c, 0], v: [-c, -s, 0] },
    second: { origin: [0, 2, 0], u: [-c, -s, 0], v: [s, -c, 0] },
  };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of expected.entries())
    assert(
      Math.abs(actual[index]! - value) <= 1e-12,
      `${actual} differs from ${expected}`,
    );
}
