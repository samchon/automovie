import type { IAutoMovieResolvedViolation, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { chainCurves } from "./chainCurves";
import { limitsBelowAdded } from "./limitsBelowAdded";
import { lineCurve } from "./lineCurve";

const { angle } = TRIAL_SETTING.tolerance;

/** Degrees per second and per second squared that each hinge allows. */
const LIMITS = { speed: 10, acceleration: 6 } as const;

/** A row of two hinges. The third statement, number 2, adds to the low one. */
const { staging } = timeStaging({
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
  test("one that the movement below keeps asks for no time and names the addition", (): void => {
    for (const [start, end] of [[1, 2], [1.5, 1.5]] as const) {
      const { violations, findings } = limitsBelowAdded(staging, movement(evenly(8)), [passed("low", "speed", 3, start, end)]);
      assert.deepEqual(violations, []);
      assert.deepEqual(findings.map(({ segments, severity }) => [segments, severity]), [[["statements", 2], "warning"]]);
    }
  });

  test("a movement that is as fast as it may be keeps its limit", (): void => {
    assert.deepEqual(limitsBelowAdded(staging, movement(evenly(10)), [passed("low", "speed", 5, 1, 2)]).violations, []);
  });

  test("one that the movement below passes too stays with what is missing without the addition", (): void => {
    const { violations, findings } = limitsBelowAdded(staging, movement(evenly(12)), [passed("low", "speed", 7, 1, 2)]);
    near(violations[0]!.remains.value, 2, angle / 8, "what is missing");
    assert.deepEqual([violations.length, findings], [1, []]);
  });

  test("what no addition touches stays as it is", (): void => {
    const others = [passed("high", "speed", 3, 1, 2), passed("low", "speed", 3, 2.5, 3), passed("low", "range", 3, 1, 2)];
    const { violations, findings } = limitsBelowAdded(staging, movement(evenly(8)), others);
    violations.forEach((one, index) => assert.equal(one, others[index]));
    assert.deepEqual([violations.length, findings], [3, []]);
  });

  test("an acceleration is told apart in the same way", (): void => {
    // 4 degrees per second squared of the way, over the whole time.
    const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, 0, 2, 0) };
    const shaken = { ...movement(curve), added: { parts: [{ statement: 2, body: 0, coordinate: 0, curve: { ...curve, coefficients: Float64Array.of(0, 0, -2, 0) } }] } };
    const { violations } = limitsBelowAdded(staging, shaken, [passed("low", "acceleration", 1, 0, 4)]);
    near(violations[0]!.remains.value, 2, angle / 8, "what is missing");
  });
});
