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
  const lay = (to: IAutoMovieResolvedPose, props: Partial<AutoMovieKinematicsApproachLaying.IProps> = {}): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =>
    AutoMovieKinematicsApproachLaying.lay({
      from: pose(-20, null), to, between: [], interval: { start: 1, end: 3 }, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], peak: 0.5, own: [], ...props,
    });
  const read = (pieces: readonly IAutoMovieResolvedPieces[], second: number, order: 0 | 1 | 2): number =>
    evaluateStagedCurve(pieces[0]?.coordinates[0], second, order)[0] ?? Number.NaN;

  test("from rest to rest it is half way in half the time, at 1.875 times the mean speed", (): void => {
    const pieces = acceptStaged(lay(pose(30, null)));
    assert.ok(Math.abs(read(pieces, 1, 0) + 20) < 1e-9 && Math.abs(read(pieces, 3, 0) - 30) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2, 0) - 5) < 0.05);
    assert.ok(Math.abs(read(pieces, 2, 1) - 1.875 * 25) < 0.5);
  });

  test("an early peak is early", (): void => {
    const pieces = acceptStaged(lay(pose(30, null), { peak: 0.4 }));
    const speeds = Array.from({ length: 201 }, (_, index) => read(pieces, 1 + index / 100, 1));
    assert.ok(Math.abs(speeds.indexOf(Math.max(...speeds)) / 100 - 0.8) < 0.05);
  });

  test("a target that is met with speed is not fetched from behind, and the movement runs on", (): void => {
    const pieces = acceptStaged(lay(pose(30, 60)));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) - 60) < 1e-6);
    for (let index = 0; index <= 200; index += 1) assert.ok(read(pieces, 1 + index / 100, 1) >= -1e-6);
    assert.ok(read(pieces, 3.2, 0) > 30);
  });

  test("a time that only a way back could fill is refused", (): void => {
    // From rest the longest time is three times the way over the speed: 1.5 seconds.
    assert.equal(lay(pose(30, 100)).success, false);
  });

  test("a coordinate with its own time waits for it", (): void => {
    const pieces = acceptStaged(lay(pose(30, null), { own: [{ body: 0, coordinate: 0, start: 2, peak: 0.5 }] }));
    assert.ok(Math.abs(read(pieces, 1.9, 0) + 20) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2.5, 0) - 5) < 0.05);
  });
});
