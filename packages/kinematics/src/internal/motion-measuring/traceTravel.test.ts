import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { askBoom } from "../test/askBoom";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import type { ITrack } from "./ITrack";
import { prepareWay } from "./prepareWay";
import { traceTravel } from "./traceTravel";

function trace(place: playStated.ICurve, since: string, start: number, tolerance: number) {
  const { staging, schedule, motion } = playStated({
    end: 2, instants: { half: 0.5 }, statements: [],
    bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.2 }), place }],
  });
  return AutoMovieKinematicsMotionMeasuring.trace({
    staging, schedule, motion, interval: { start, end: 2 }, measure: 0, tolerance,
    statement: askBoom(staging, {
      type: "within", tolerance, within: { most: 9 },
      measure: { type: "travel", frame: { type: "body", body: "cart" }, in: { type: "world" }, since: { type: "instant", id: since } },
    }),
  });
}

describe("The distance covered between readings", (): void => {
  test.each([
    {
      name: "a return after one second", place: [[0, 0.6, -0.3], 0, 0], since: "start", start: 0,
      distance: (t: number) => 0.3 + 0.3 * (t - 1) * Math.abs(t - 1),
    },
    {
      name: "counting begins after the trace", place: [[0, 0.3], [0, 0.4], 0], since: "half", start: 0,
      distance: (t: number) => 0.5 * Math.max(0, t - 0.5),
    },
    {
      name: "a trace that begins after counting", place: [[0, 0.3], [0, 0.4], 0], since: "half", start: 1.25,
      distance: (t: number) => 0.5 * (t - 0.5),
    },
    {
      name: "a changing speed with nonzero jerk", place: [[0, 0, 0, 0.002], 0, 0], since: "start", start: 0,
      distance: (t: number) => 0.002 * t * t * t,
    },
    {
      name: "a bend with unit speed at the start", place: [[0, 1], [0, 0, 0.02], 0], since: "start", start: 0,
      // Integrate sqrt(1 + (0.04t)^2) independently by the binomial series through degree ten.
      distance: (t: number) => {
        const x = 0.0016 * t * t;
        return t * (1 + x * (1 / 6 + x * (-1 / 40 + x * (1 / 112 + x * (-5 / 1152 + x * 7 / 2816)))));
      },
    },
    {
      name: "the count begins at the end", place: [[0, 1], 0, 0], since: "last", start: 0,
      distance: () => 0,
    },
  ])("$name", ({ place, since, start, distance }): void => {
    const result = trace(place, since, start, 0.001);
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    const { values, error, unit } = result.value;
    assert.equal(unit, "m");
    assert.equal(values.times[0], start);
    assert.equal(values.times.at(-1), 2);
    assert.ok(error <= 0.001);
    const read = new Float64Array(1);
    for (let i = 0; i <= 4096; ++i) {
      const second = start + (2 - start) * i / 4096;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(values, second, i === 4096 ? "left" : "right", read);
      assert.ok(Math.abs(read[0]! - distance(second)) <= error);
    }
  });

  test("an exhausted bound retains the warning from the sampled integral", (): void => {
    const result = trace([[0, 0, 0, 1], 0, 0], "start", 0, 0.00001);
    assert.ok(result.success);
    assert.ok(result.warnings?.some(({ kind }) => kind === "undecided"));
  });

  test.each([
    { speed: 1, acceleration: 0.002, base: 0.5, peak: 0.001 },
    { speed: 0.0008, acceleration: Infinity, base: 0, peak: 0.0008 },
  ])("bounds a speed peak of $peak without jerk using the whole interval", ({ speed, acceleration, base, peak }) => {
    let reads = 0;
    const distance = (t: number) => base * t + peak * (t <= 0.5 ? t * t : 0.5 - (1 - t) * (1 - t));
    const track: ITrack = {
      cuts: [],
      read: (second) => {
        ++reads;
        return {
          place: Float64Array.of(distance(second), 0, 0),
          placeRate: Float64Array.of(base + 2 * peak * Math.min(second, 1 - second), 0, 0),
          axes: new Float64Array(9), axesRate: new Float64Array(9),
        };
      },
    };
    const traced = traceTravel(track, {
      knots: [],
      rates: () => ({ place: Float64Array.of(1, speed, acceleration, Infinity, Infinity), turn: new Float64Array(5) }),
    }, 0, { start: 0, end: 1 }, 0.001, 0.001);
    assert.ok(traced);
    assert.equal(reads, 2);
    assert.ok(traced.error <= 0.001);
    const value = new Float64Array(1);
    for (let i = 0; i <= 256; ++i) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(traced.values, i / 256, "right", value);
      assert.ok(Math.abs(value[0]! - distance(i / 256)) <= traced.error);
    }
    assert.equal(reads, 2);
  });

  test.each([8, 16])("reads each side once over %i changes of speed", (end): void => {
    const cuts = Array.from({ length: end }, (_, i) => i + 1);
    const rates = new Float64Array(5);
    rates[1] = end;
    let reads = 0;
    let bounds = 0;
    const track: ITrack = {
      cuts,
      read: (second, side) => {
        ++reads;
        const speed = side === "left" ? Math.ceil(second) : Math.floor(second) + 1;
        return {
          place: Float64Array.of(second * (second + 1) / 2, 0, 0),
          placeRate: Float64Array.of(speed, 0, 0), axes: new Float64Array(9), axesRate: new Float64Array(9),
        };
      },
    };
    const traced = traceTravel(track, {
      knots: cuts,
      rates: () => {
        ++bounds;
        return { place: rates, turn: new Float64Array(5) };
      },
    }, 0, { start: 0, end }, 0.001, 0.001);
    assert.ok(traced);
    assert.equal(traced.values.times.length, end + 1);
    let samples = 0;
    const integrated = prepareWay({
      begun: 0, cuts, whole: end, resolution: 0.001, shortest: 0.001,
      speeds: (second) => {
        ++samples;
        return [Math.floor(second) + 1];
      },
    });
    const value = new Float64Array(1);
    for (const second of cuts) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(traced.values, second, "left", value);
      const distance = second * (second + 1) / 2;
      assert.equal(value[0], distance);
      const prior = integrated(second);
      assert.ok(!("type" in prior) && Math.abs(prior[0]! - distance) <= 0.001);
    }
    assert.equal(bounds, end);
    assert.equal(reads, 2 * end);
    assert.equal(samples, 12 * end);
  });
});
