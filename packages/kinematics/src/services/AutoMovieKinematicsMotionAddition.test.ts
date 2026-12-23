import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAddition,
  IAutoMovieStagingInterval,
  IAutoMovieStagingManner,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const evaluate = (curve: IAutoMovieStagedCurve | null | undefined, second: number): number => {
  if (!curve) return Number.NaN;
  const piece: number = Math.max(0, curve.times.subarray(0, -1).filter((time) => time <= second).length - 1);
  const u: number = second - (curve.times[piece] ?? 0);
  return [0, 1, 2, 3].reduce((sum, power) => sum + (curve.coefficients[4 * piece + power] ?? 0) * u ** power, 0);
};
const location = HORSE_TROTS_STAGING.location;
const always: IAutoMovieStagingInterval = { type: "interval", from: { type: "instant", id: "start" }, to: null };
const wave = (id: string, amplitude: number, period: number): IAutoMovieStagingAddition => ({
  type: "addition", id, location, during: always, ramp: 0, law: { type: "wave", period, sines: [{ amplitude, phase: 0 }] },
  on: [{ type: "coordinate", coordinate: { body: "horse", of: "loin", axis: "flex" }, factor: 2 }],
});

describe("Additions over a movement", (): void => {
  /** Values of the first turn of the back at a second, over a body at rest for some seconds. */
  const add = (additions: readonly (IAutoMovieStagingAddition | IAutoMovieStagingManner)[], end: number): ((second: number) => number) => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...HORSE_TROTS_STAGING, end: { type: "instant", id: "stop" },
      statements: [
        { type: "instant", id: "start", location, at: { type: "second", second: 0 } },
        { type: "instant", id: "stop", location, at: { type: "second", second: end } },
        ...additions,
      ],
    }));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? end));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const numbers = Int32Array.from(staging.statements.flatMap((one, index) => (one.statement.type === "addition" || one.statement.type === "manner" ? [index] : [])));
    const { pieces } = acceptStaged(AutoMovieKinematicsMotionAddition.add({
      staging, schedule, additions: numbers, follows: [], tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-3 },
      pieces: staging.bodies.map((body, index) => ({
        body: index, interval: { start: 0, end }, holder: -1, place: null, attitude: null, coordinates: body.rig.coordinates.map(() => null),
        still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
      })),
    }));
    const flex: number = (staging.bodies[1]?.rig.coordinates ?? []).findIndex((one) => one.of === "loin" && one.axis === "flex");
    const curve = pieces.find((one) => one.body === 1)?.coordinates[flex];
    return (second) => evaluate(curve, second);
  };

  test("two waves sum up in either order", (): void => {
    const [first, second] = [wave("one", 1, 2), wave("two", 0.5, 0.7)];
    const [ahead, back] = [add([first, second], 4), add([second, first], 4)];
    for (const at of [0.3, 1.1, 2.6]) {
      const expected: number = 2 * Math.sin((2 * Math.PI * at) / 2) + Math.sin((2 * Math.PI * at) / 0.7);
      assert.ok(Math.abs(ahead(at) - expected) < 2e-3);
      assert.equal(ahead(at), back(at));
    }
  });

  test("noise depends on the second and the seed alone", (): void => {
    const noise = (seed: number): IAutoMovieStagingAddition => ({ ...wave("one", 1, 1), law: { type: "noise", seed, frequency: 1.5, parts: 3 } });
    const [short, long, other] = [add([noise(4)], 2), add([noise(4)], 5), add([noise(5)], 2)];
    for (const at of [0.4, 0.9, 1.7]) {
      assert.ok(Math.abs(short(at) - long(at)) < 2e-3);
      assert.ok(Math.abs(short(at)) <= 2 + 1e-3);
    }
    assert.ok(Math.abs(short(0.9) - other(0.9)) > 1e-3);
  });

  test("a ramp starts from nothing", (): void => {
    const value = add([{ ...wave("one", 1, 0.5), ramp: 1 }], 4);
    assert.ok(Math.abs(value(0)) < 1e-9);
    assert.ok(Math.abs(value(4)) < 1e-6);
    assert.ok(Math.abs(value(2.125) - 2) < 2e-3);
  });

  test("a spread follows its seed and is nothing at a spread of 0", (): void => {
    const drawn = (seed: number, free: number): IAutoMovieStagingManner => ({ type: "manner", id: "loose", location, body: "horse", during: always, shift: { free }, seed });
    const [one, same, other, none] = [add([drawn(4, 1)], 3), add([drawn(4, 1)], 3), add([drawn(5, 1)], 3), add([drawn(4, 0)], 3)];
    const seconds: readonly number[] = [0.2, 1.1, 2.7];
    for (const at of seconds) assert.equal(one(at), same(at));
    assert.ok(seconds.some((at) => Math.abs(one(at) - other(at)) > 1e-6));
    for (const at of seconds) assert.ok(Number.isNaN(none(at)) || none(at) === 0);
  });

  test("a decay follows its formula", (): void => {
    const value = add([{ ...wave("one", 1, 1), law: { type: "decay", from: { type: "instant", id: "start" }, frequency: 2, damping: 0.2, start: "speed" } }], 3);
    const [w, damped] = [4 * Math.PI, 4 * Math.PI * Math.sqrt(1 - 0.04)];
    for (const at of [0.1, 0.4, 1])
      assert.ok(Math.abs(value(at) - (2 * Math.exp(-0.2 * w * at) * Math.sin(damped * at)) / damped) < 2e-3);
  });
});
