import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { limitsBelowAdded } from "./limitsBelowAdded";

const { angle } = TRIAL_SETTING.tolerance;

/** Degrees per second and per second squared that each hinge allows. */
const LIMITS = { speed: 10, acceleration: 6 } as const;

/** A row of two hinges. The third statement, number 2, adds to the low one. */
const timed: ITimed = timeStaging({
  ...TRIAL_SETTING, id: "row", end: atMoment("end"),
  bodies: [placeBody("row", createRowRig("row", ["low", "high"], LIMITS), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("end", 4),
    addOver("shakes", "row", "low", spanOf(atMoment("begin"), atMoment("end")), { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] }),
  ],
});

/** The low hinge as it is played, with an even addition of 5 degrees a second from 1 s to 2 s. */
const movement = (played: IAutoMovieStagedCurve): Parameters<typeof limitsBelowAdded>[1] => ({
  pieces: [{ body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [played, null], still: new Float64Array(2) }],
  added: { parts: [{ statement: 2, body: 0, coordinate: 0, curve: lineCurve("scalar", 1, 2, [0], [5]) }] },
});
/** An even way of some degrees a second with this addition on it, which falls away at 2 s. */
const evenly = (speed: number): IAutoMovieStagedCurve => chainCurves([
  lineCurve("scalar", 0, 1, [0], [speed]),
  lineCurve("scalar", 1, 2, [speed], [2 * speed + 5]),
  lineCurve("scalar", 2, 4, [2 * speed], [4 * speed]),
]);

const passed = (part: string, field: string, value: number, start: number, end: number): IAutoMovieResolvedViolation => ({
  of: { type: "limit", body: "row", part, field, limit: { value: field === "acceleration" ? LIMITS.acceleration : LIMITS.speed, unit: field === "acceleration" ? "deg/s2" : "deg/s" } },
  statement: -1, bodies: Int32Array.of(0), interval: { start, end }, worst: start, remains: { value, unit: field === "acceleration" ? "deg/s2" : "deg/s" },
});

describe("Limits of a movement with additions", (): void => {
  for (const direction of [1, -1] as const)
    test(`an addition reports the magnitude of the played acceleration in either direction (${direction})`, (): void => {
      const curve = (amount: number): IAutoMovieStagedCurve => ({
        kind: "scalar", width: 1, times: Float64Array.of(0, 4),
        coefficients: Float64Array.of(0, 0, direction * amount / 2, 0),
      });
      const added = { parts: [{ statement: 2, body: 0, coordinate: 0, curve: curve(4) }] };
      const violation = passed("low", "acceleration", direction * 2, 0, 4);
      const { violations, findings } = limitsBelowAdded(timed, { ...movement(curve(8)), added }, [violation], Int32Array.of(0));
      assert.deepEqual(violations, []);
      assert.deepEqual(findings.map(({ segments, value, severity }) => [segments, value, severity]),
        [[["statements", 2], 8, "warning"]]);
      assert.equal(violation.remains.value, direction * 2);
    });

  for (const direction of [1, -1] as const)
    test(`an addition reports the magnitude of the played speed in either direction (${direction})`, (): void => {
      // The base travels at eight degrees a second and the addition at five
      // more in the same direction. The limit applies to the magnitude.
      const played = lineCurve("scalar", 0, 4, [0], [52 * direction]);
      const curve = lineCurve("scalar", 0, 4, [0], [20 * direction]);
      const added = { parts: [{ statement: 2, body: 0, coordinate: 0, curve }] };
      const violation = passed("low", "speed", direction * 3, 0, 4);
      const { violations, findings } = limitsBelowAdded(timed, { ...movement(played), added }, [violation], Int32Array.of(0));
      assert.deepEqual(violations, []);
      assert.deepEqual(findings.map(({ segments, value, severity }) => [segments, value, severity]),
        [[["statements", 2], 13, "warning"]]);
      assert.equal(violation.remains.value, direction * 3);
    });

  test("one that the movement below keeps asks for no time and names the addition", (): void => {
    for (const [start, end] of [[1, 2], [1.5, 1.5]] as const) {
      const { violations, findings } = limitsBelowAdded(timed, movement(evenly(8)), [passed("low", "speed", 3, start, end)], Int32Array.of(0));
      assert.deepEqual(violations, []);
      assert.deepEqual(findings.map(({ segments, severity }) => [segments, severity]), [[["statements", 2], "warning"]]);
    }
  });

  test("a movement keeps its limit while it lacks no more than the tolerance of time", (): void => {
    // One phase lasts all 4 seconds.
    const { time } = TRIAL_SETTING.tolerance;
    for (const [lacks, left] of [[0, 0], [time / 2, 0], [2 * time, 1]] as const) {
      const { violations } = limitsBelowAdded(timed, movement(evenly(10 * (1 + lacks / 4))), [passed("low", "speed", 5, 1, 2)], Int32Array.of(0));
      assert.equal(violations.length, left);
    }
  });

  test("one that the movement below passes too stays with what is missing without the addition", (): void => {
    const { violations, findings } = limitsBelowAdded(timed, movement(evenly(12)), [passed("low", "speed", 7, 1, 2)], Int32Array.of(0));
    near(violations[0]!.remains.value, 2, angle / 8, "what is missing");
    near(violations[0]!.certain!, 2, angle / 8, "what every way misses");
    assert.deepEqual([violations.length, findings], [1, []]);
  });

  test("where only the cubic of the movement below passes, no way is said to need time", (): void => {
    // 32 degrees from rest to rest in 4 seconds: 8 a second in the mean and 12 in the middle.
    const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, 0, 6, -1) };
    const still = { ...movement(curve), added: { parts: [{ statement: 2, body: 0, coordinate: 0, curve: lineCurve("scalar", 0, 4, [0], [0]) }] } };
    const { violations } = limitsBelowAdded(timed, still, [passed("low", "speed", 2, 1, 3)], Int32Array.of(0));
    near(violations[0]!.remains.value, 2, angle / 8, "what is missing");
    assert.equal(violations[0]!.certain, 0);
  });

  test("what no addition touches stays as it is", (): void => {
    const others = [passed("high", "speed", 3, 1, 2), passed("low", "speed", 3, 2.5, 3), passed("low", "range", 3, 1, 2)];
    const { violations, findings } = limitsBelowAdded(timed, movement(evenly(8)), others, Int32Array.of(1, 0, -1));
    violations.forEach((one, index) => assert.equal(one, others[index]));
    assert.deepEqual([violations.length, findings], [3, []]);
  });

  test("an acceleration is told apart in the same way", (): void => {
    // 4 degrees per second squared of the way, over the whole time.
    const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, 0, 2, 0) };
    const shaken = { ...movement(curve), added: { parts: [{ statement: 2, body: 0, coordinate: 0, curve: { ...curve, coefficients: Float64Array.of(0, 0, -2, 0) } }] } };
    const { violations } = limitsBelowAdded(timed, shaken, [passed("low", "acceleration", 1, 0, 4)], Int32Array.of(0));
    near(violations[0]!.remains.value, 2, angle / 8, "what is missing");
    near(violations[0]!.certain!, 2, angle / 8, "what every way misses");
  });
});
