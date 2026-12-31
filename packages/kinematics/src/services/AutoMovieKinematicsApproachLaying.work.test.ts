import { observeWork } from "@automovie/config";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsApproachLaying } from "./AutoMovieKinematicsApproachLaying";

const pose = (value: number, coordinates: number): IAutoMovieResolvedPose => ({
  bodies: [{
    body: 0, root: { position: { x: value / 100, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    values: new Float64Array(coordinates).fill(value), velocity: null, rates: null,
  }],
});

/** Swing `coordinates` coordinates and the root through `count` targets, a second apart, and give the charge. */
function charge(count: number, coordinates: number): number {
  const { plain, observed, after, charged, live, stops } = observeWork((work) => AutoMovieKinematicsApproachLaying.lay({
    from: pose(0, coordinates), over: null, start: 0, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 },
    unknowns: [{
      body: 0, root: true, coordinates: Int32Array.from({ length: coordinates }, (_, i) => i),
      tolerances: new Float64Array(coordinates).fill(1e-3),
    }],
    targets: Array.from({ length: count }, (_, k) => ({
      second: k + 1, pose: pose(k % 2 ? 0 : 30, coordinates), own: [], beside: [],
      through: k === 0 ? [{ second: 0.5, pose: pose(20, coordinates) }] : [],
      time: { begin: k, peak: 0.5, share: 1, stop: null },
    })),
  }, work));
  acceptStaged(plain);
  assert.deepEqual(observed, plain);
  assert.deepEqual(after, plain);
  assert.equal(live, 0);
  assert.deepEqual(stops.map(([stopped, held]) => [stopped, held]), stops.map(() => [true, 0]));
  return charged["operations"]!;
}

test("an approach charges in proportion to its targets and coordinates and keeps its answer", () => {
  const [one, two] = [charge(8, 2), charge(16, 2)];
  // Movements that end at their target reach no further than their neighbours.
  assert.ok(two! > one! && two! <= 2.5 * one!, `${one} and ${two}`);
  const wide = charge(8, 4);
  assert.ok(wide > one! && wide <= 2 * one!, `${one} and ${wide}`);
});
