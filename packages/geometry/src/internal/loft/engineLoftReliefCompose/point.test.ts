import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { point } from "./point";
import { prepareReliefPointStation } from "./prepareReliefPointStation";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

const bump: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 7,
  columns: 7,
  heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
    index === 24 ? 9 : 0,
  ),
};

test("adds each relief's height along its direction, in place", (): void => {
  const p: AutoMovieVector3Tuple = [1, 2, 3];
  const result: ReturnType<typeof point> = point(p, [bump, { ...bump, axis: [0, 0, 1] }], 20, 0.5);
  assert.ok(result.success);
  assert.deepEqual(p, [5, 2, 7]);
});

test("leaves the point unchanged outside every window", (): void => {
  const p: AutoMovieVector3Tuple = [1, 2, 3];
  assert.ok(point(p, [bump], 40, 0.5).success);
  assert.deepEqual(p, [1, 2, 3]);
});

test("refuses a nonzero relief at a collapsed pole", (): void => {
  const result: ReturnType<typeof point> = point([0, 0, 0], [bump], 20, 0.5, true);
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /deformed pole/);
});

test("a refused direction leaves the caller's original point intact", (): void => {
  const good: IAutoMovieLoftRelief = {
    name: "base",
    stations: { start: 10, end: 30 },
    phases: { start: 0, end: 1 },
    axis: [1, 0, 0],
    rows: 4,
    columns: 4,
    heights: new Array<number>(16).fill(1),
  };
  const refused: IAutoMovieLoftRelief = {
    ...good,
    name: "refused",
    bearing: { turn: new Array<number>(16).fill(0) },
  };
  const original: AutoMovieVector3Tuple = [3, 4, 5];
  const target: AutoMovieVector3Tuple = [...original];
  const result: ReturnType<typeof point> = point(target, [good, refused], 20, 0.5);
  assert.ok(!result.success);
  assert.equal(result.errors[0]?.path, "$input.relief.turn");
  assert.deepEqual(target, original);

  const accepted: ReturnType<typeof point> = point(target, [good], 20, 0.5);
  assert.ok(accepted.success);
  // Equal controls of 1 give a height of 1, for the weights add up to one.
  assert.ok(Math.abs(target[0] - 4) < 1e-14);
  assert.deepEqual(target.slice(1), [4, 5]);
});

test("prepareReliefPointStation skips inactive stations and matches point bit-identically", (): void => {
  const shifted: IAutoMovieLoftRelief = {
    ...bump,
    name: "shifted",
    axis: [0, 1, 0],
    shift: Array.from({ length: 49 }, (_: unknown, index: number): number =>
      index === 24 ? 1.5 : 0,
    ),
  };
  const turned: IAutoMovieLoftRelief = {
    ...bump,
    name: "turned",
    stations: { start: 15, end: 35 },
    turn: [0, 0, 1],
  };
  const reliefs: readonly IAutoMovieLoftRelief[] = [bump, shifted, turned];

  assert.equal(prepareReliefPointStation([], 20), null);
  assert.equal(prepareReliefPointStation(reliefs, 10), null);
  assert.equal(prepareReliefPointStation(reliefs, 35), null);
  assert.equal(prepareReliefPointStation(reliefs, 50), null);

  for (const station of [12, 20, 27.5, 32]) {
    const apply = prepareReliefPointStation(reliefs, station);
    assert.ok(apply !== null);
    for (const phase of [-0.5, 0.0, 0.25, 0.5, 0.75, 1.5]) {
      const preparedPoint: AutoMovieVector3Tuple = [1.25, -2.5, 3.75];
      const directPoint: AutoMovieVector3Tuple = [1.25, -2.5, 3.75];
      const preparedResult = apply(preparedPoint, phase);
      const directResult = point(directPoint, reliefs, station, phase);
      assert.equal(preparedResult.success, directResult.success);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Object.is(preparedPoint[k], directPoint[k]), `coord ${k}`);
    }
  }

  const collapsedApply = prepareReliefPointStation([bump], 20, true);
  assert.ok(collapsedApply !== null);
  const poleResult = collapsedApply([0, 0, 0], 0.5);
  assert.ok(!poleResult.success);
  assert.match(poleResult.errors[0]!.reason, /deformed pole/);
});
