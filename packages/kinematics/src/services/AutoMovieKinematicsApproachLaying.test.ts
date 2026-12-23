import type {
  IAutoMovieResolvedPieces,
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
  ): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =>
    AutoMovieKinematicsApproachLaying.lay({
      from: pose(-20, null), start: 1, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      targets: targets.map((target) => ({ half: null, own: [], beside: [], time: { begin: 1, peak: 0.5, share: 1 }, ...target })),
    });
  const read = (pieces: readonly IAutoMovieResolvedPieces[], second: number, order: 0 | 1 | 2): number =>
    evaluateStagedCurve(pieces[0]?.coordinates[0], second, order)[0] ?? Number.NaN;

  test("from rest to rest it is half way in half the time and rests at both ends", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null) }]));
    assert.ok(Math.abs(read(pieces, 1, 0) + 20) < 1e-9 && Math.abs(read(pieces, 3, 0) - 30) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2, 0) - 5) < 1e-6);
    for (const second of [1, 3]) for (const order of [1, 2] as const) assert.ok(Math.abs(read(pieces, second, order)) < 1e-6);
  });

  test("an early peak is early", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), time: { begin: 1, peak: 0.4, share: 1 } }]));
    const speeds = Array.from({ length: 201 }, (_, index) => read(pieces, 1 + index / 100, 1));
    assert.ok(Math.abs(speeds.indexOf(Math.max(...speeds)) / 100 - 0.8) < 0.02);
  });

  test("a target that is met with speed is not fetched from behind, and the movement runs on", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, 60), time: { begin: 1, peak: 0.5, share: null } }]));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) - 60) < 1e-6);
    for (let index = 0; index <= 200; index += 1) assert.ok(read(pieces, 1 + index / 100, 1) >= -1e-6);
    assert.ok(read(pieces, 3.2, 0) > 30);
  });

  test("a time that only a way back could fill is refused", (): void => {
    // No movement needs three times its way over its speed: here 1.5 seconds.
    assert.equal(lay([{ second: 3, pose: pose(30, 100), time: { begin: 1, peak: 0.5, share: null } }]).success, false);
  });

  test("two targets are met without a stop where it turns", (): void => {
    const pieces = acceptStaged(lay([
      { second: 1.5, pose: pose(-30, null) },
      { second: 1.8, pose: pose(-10, null), time: { begin: 1.44, peak: 0.5, share: 0.68 } },
    ]));
    assert.ok(Math.abs(read(pieces, 1.5, 0) + 30) < 1e-6 && Math.abs(read(pieces, 1.8, 0) + 10) < 1e-6);
    assert.ok(read(pieces, 1.5, 2) > 100 && read(pieces, 1.8, 1) > 0);
    // It goes beyond the turning point by no more than a few hundredths of the way back.
    for (let index = 0; index <= 80; index += 1) assert.ok(read(pieces, 1 + index / 100, 0) > -30.5);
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
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), own: [{ body: 0, coordinate: 0, begin: 2, peak: 0.5, share: 1 }] }]));
    assert.ok(Math.abs(read(pieces, 1.9, 0) + 20) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2.5, 0) - 5) < 1e-6);
  });
});
