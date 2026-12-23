import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsApproachLaying } from "./AutoMovieKinematicsApproachLaying";

describe("The way to a target", (): void => {
  const pose = (value: number, rate: number | null): IAutoMovieResolvedPose => ({
    bodies: [{
      body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values: Float64Array.of(value),
      velocity: null, rates: rate === null ? null : Float64Array.of(rate),
    }],
  });
  const lay = (
    targets: readonly (Pick<AutoMovieKinematicsApproachLaying.ITarget, "second" | "pose"> & Partial<AutoMovieKinematicsApproachLaying.ITarget>)[],
  ): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid> =>
    AutoMovieKinematicsApproachLaying.lay({
      from: pose(-20, null), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 }, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      targets: targets.map((target) => ({ half: null, own: [], beside: [], time: { begin: 1, peak: 0.5, share: 1, stop: null }, ...target })),
    });
  const read = (laid: AutoMovieKinematicsApproachLaying.ILaid, second: number, order: 0 | 1 | 2): number =>
    evaluateStagedCurve(laid.pieces[0]?.coordinates[0], second, order)[0] ?? Number.NaN;

  test("from rest to rest it is half way in half the time and rests at both ends", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null) }]));
    assert.ok(Math.abs(read(pieces, 1, 0) + 20) < 1e-9 && Math.abs(read(pieces, 3, 0) - 30) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2, 0) - 5) < 1e-6);
    for (const second of [1, 3]) for (const order of [1, 2] as const) assert.ok(Math.abs(read(pieces, second, order)) < 1e-6);
  });

  test("an early peak is early", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), time: { begin: 1, peak: 0.4, share: 1, stop: null } }]));
    const speeds = Array.from({ length: 201 }, (_, index) => read(pieces, 1 + index / 100, 1));
    assert.ok(Math.abs(speeds.indexOf(Math.max(...speeds)) / 100 - 0.8) < 0.02);
  });

  test("a target that is met with speed is not fetched from behind, and the movement runs on", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, 60), time: { begin: 1, peak: 0.5, share: null, stop: null } }]));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) - 60) < 1e-6);
    for (let index = 0; index <= 200; index += 1) assert.ok(read(pieces, 1 + index / 100, 1) >= -1e-6);
    assert.ok(read(pieces, 3.2, 0) > 30);
  });

  test("a time that only a way back could fill is refused", (): void => {
    // No movement needs three times its way over its speed: here 1.5 seconds.
    assert.equal(lay([{ second: 3, pose: pose(30, 100), time: { begin: 1, peak: 0.5, share: null, stop: null } }]).success, false);
  });

  test("two targets are met without a stop where it turns", (): void => {
    const pieces = acceptStaged(lay([
      { second: 1.5, pose: pose(-30, null) },
      { second: 1.8, pose: pose(-10, null), time: { begin: 1.44, peak: 0.5, share: 0.68, stop: null } },
    ]));
    assert.ok(Math.abs(read(pieces, 1.5, 0) + 30) < 1e-6 && Math.abs(read(pieces, 1.8, 0) + 10) < 1e-6);
    assert.ok(read(pieces, 1.5, 2) > 100 && read(pieces, 1.8, 1) > 0);
    for (let index = 0; index <= 80; index += 1) assert.ok(read(pieces, 1 + index / 100, 0) > -30.01);
    assert.ok(Math.abs(read(pieces, 1.5, 1)) < 1e-3);
    assert.deepEqual(pieces.beyond, []);
  });

  test("a speed against the way is met, and how far it goes past is told", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, -20), time: { begin: 1, peak: 0.5, share: null, stop: null } }]));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) + 20) < 1e-6);
    const highest = Math.max(...Array.from({ length: 2001 }, (_, index) => read(pieces, 1 + index / 1000, 0)));
    const [beyond] = pieces.beyond;
    assert.ok(beyond && beyond.target === 0 && beyond.amount > 0.01 && Math.abs(beyond.amount - (highest - 30)) < 1e-3);
  });

  test("what still moves comes to rest in the stated seconds", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, 60), time: { begin: 1, peak: 0.5, share: null, stop: 0.2 } }]));
    assert.ok(Math.abs(read(pieces, 3, 1) - 60) < 1e-6 && Math.abs(read(pieces, 3.2, 1)) < 1e-6);
    // An even loss of speed takes half of the speed times the seconds.
    assert.ok(Math.abs(read(pieces, 3.2, 0) - 36) < 0.5);
  });

  test("a coordinate with little room stops by itself, and another one goes on as before", (): void => {
    const both = (rate: number | null): IAutoMovieResolvedPose => ({
      bodies: pose(0, null).bodies.map((body) => ({ ...body, values: Float64Array.of(rate === null ? -20 : 30, rate === null ? -20 : 30), rates: rate === null ? null : Float64Array.of(rate, rate) })),
    });
    const [free, short] = [null, 0.05].map((stop) => acceptStaged(AutoMovieKinematicsApproachLaying.lay({
      from: both(null), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 }, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      targets: [{
        second: 3, pose: both(60), half: null, beside: [], time: { begin: 1, peak: 0.5, share: null, stop: null },
        own: [{ body: 0, coordinate: 1, begin: 1, peak: 0.5, share: null, stop }],
      }],
    })));
    assert.ok(free && short);
    for (let index = 0; index <= 60; index += 1) assert.equal(read(short, 1 + index / 20, 0), read(free, 1 + index / 20, 0));
    assert.ok(Math.abs(evaluateStagedCurve(short.pieces[0]?.coordinates[1], 3.05, 1)[0] ?? 1) < 1e-6);
    assert.ok(read(short, 3.05, 1) > 1);
  });

  test("a pose half way is met and leaves both ends as they were", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), half: pose(8, null) }]));
    assert.ok(Math.abs(read(pieces, 2, 0) - 8) < 1e-6);
    assert.ok(Math.abs(read(pieces, 1, 1)) < 1e-6 && Math.abs(read(pieces, 3, 1)) < 1e-6);
  });

  test("a stated movement goes out and comes back, and the target is met all the same", (): void => {
    const beside = [[1, 2, 40], [2, 3, -40]].map(([begin = 0, end = 0, change = 0]) => ({ body: 0, coordinate: 0, begin, end, peak: 0.5, change }));
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(-20, null), beside }]));
    assert.ok(Math.abs(read(pieces, 2, 0) - 20) < 1e-6 && Math.abs(read(pieces, 3, 0) + 20) < 1e-6);
    const further = acceptStaged(lay([{ second: 3, pose: pose(30, null), beside: beside.slice(0, 1) }]));
    assert.ok(Math.abs(read(further, 3, 0) - 30) < 1e-6);
  });

  test("a coordinate with its own time waits for it", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), own: [{ body: 0, coordinate: 0, begin: 2, peak: 0.5, share: 1, stop: null }] }]));
    assert.ok(Math.abs(read(pieces, 1.9, 0) + 20) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2.5, 0) - 5) < 1e-6);
  });
});
