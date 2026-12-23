import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsPoseJoining } from "./AutoMovieKinematicsPoseJoining";

describe("Curves through solved poses", (): void => {
  const BOOM: number = 1;
  /** Join the boom's value through some seconds; everything else is at rest. */
  const join = (
    seconds: readonly number[], value: (second: number) => number, rate: (second: number) => number,
    more: Partial<AutoMovieKinematicsPoseJoining.IProps> = {},
  ): ((second: number) => number) => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const zero = { x: 0, y: 0, z: 0 };
    const pose = (second: number): IAutoMovieResolvedPose => ({
      bodies: staging.bodies.map((body, index) => {
        const mine = (coordinate: number): boolean => index === 1 && coordinate === BOOM;
        return {
          body: index, root: { position: zero, rotation: { ...zero, w: 1 } }, velocity: { linear: zero, angular: zero },
          values: Float64Array.from(body.rig.coordinates, (one, number) => (mine(number) ? value(second) : one.rest)),
          rates: Float64Array.from(body.rig.coordinates, (_, number) => (mine(number) ? rate(second) : 0)),
        };
      }),
    });
    const pieces = acceptStaged(AutoMovieKinematicsPoseJoining.join({
      staging, base: null, holders: Int32Array.of(-1, -1), unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(BOOM) }],
      knots: seconds.map((second) => ({ second, before: null, after: pose(second) })), ends: [{ type: "kept" }, { type: "kept" }], ...more,
    }));
    return (second) => evaluateStagedCurve(pieces.find((one) => one.body === 1)?.coordinates[BOOM], second)[0] ?? Number.NaN;
  };

  test("a cubic is met at every second", (): void => {
    const value = (second: number): number => 3 + 2 * second - second ** 2 + 0.25 * second ** 3;
    const joined = join([0, 1.5, 4], value, (second) => 2 - 2 * second + 0.75 * second ** 2);
    for (const second of [0, 0.4, 1.5, 2.9, 4]) assert.ok(Math.abs(joined(second) - value(second)) < 1e-9);
  });

  test("the error of a sine falls with the fourth power of the step", (): void => {
    const [coarse, fine] = [4, 8].map((count) => {
      const seconds = Array.from({ length: count + 1 }, (_, index) => (4 * index) / count);
      const joined = join(seconds, Math.sin, Math.cos);
      return Math.max(...Array.from({ length: 401 }, (_, index) => Math.abs(joined(index / 100) - Math.sin(index / 100))));
    });
    assert.ok((coarse ?? 0) / (fine ?? 1) > 12 && (coarse ?? 0) / (fine ?? 1) < 20);
  });

  test("a correction grows out of the base and is nothing at its end", (): void => {
    const interval = { start: 0, end: 4 };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const flat = (value: number): IAutoMovieStagedCurve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(value, 0, 0, 0) });
    const base: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
      body: index, interval, holder: -1, place: null, attitude: null, still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
      coordinates: body.rig.coordinates.map((_, number) => (index === 1 && number === BOOM ? flat(10) : null)),
    }));
    const joined = join([2], () => 13, () => 0, { base, ends: [{ type: "nothing", second: 1 }, { type: "nothing", second: 3 }] });
    assert.ok(Math.abs(joined(1)) < 1e-9);
    assert.ok(Math.abs(joined(1.5) - 1.5) < 1e-9);
    assert.ok(Math.abs(joined(2) - 3) < 1e-9);
    assert.ok(Math.abs(joined(3)) < 1e-9);
  });
});
