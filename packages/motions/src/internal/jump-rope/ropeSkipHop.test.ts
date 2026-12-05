import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ropeSkipHop } from "./ropeSkipHop";

import { assert, test } from "../../../../../test/src/support/unit";

const G: number = AutoMovieEngineGravity.STANDARD;
const TOLERANCE: number = 1e-12;

test("centres the default 0.26 s flight in the 1.7 Hz period", () => {
  const hop = ropeSkipHop({}, 0);
  const period: number = 1 / 1.7;
  assert.equal(hop.duration, period);
  assert.equal(hop.flight, 0.26);
  assert.ok(Math.abs(hop.takeoff - (period - 0.26) / 2) <= TOLERANCE);
  assert.ok(Math.abs(hop.under - period / 2) <= TOLERANCE);
  assert.ok(Math.abs(hop.landed - (period + 0.26) / 2) <= TOLERANCE);
  assert.deepEqual(
    hop.events.map(({ name }) => name),
    ["ropeOverhead", "takeoff", "ropeUnder", "landed"],
  );
  assert.deepEqual(
    hop.events.map(({ time }) => time),
    [0, hop.takeoff, hop.under, hop.landed],
  );
});

test("rises on the ballistic parabola in flight, peaking g f² / 8 at the apex", () => {
  const hop = ropeSkipHop({ flightDuration: 0.3, period: 0.8 }, 2);
  // Takeoff at 0.25 s, landing at 0.55 s.
  assert.ok(Math.abs(hop.takeoff - 0.25) <= TOLERANCE);
  assert.ok(Math.abs(hop.landed - 0.55) <= TOLERANCE);
  for (const u of [0, 0.1, 0.15, 0.2, 0.29]) {
    const expected: number = (G * u * (0.3 - u)) / 2;
    assert.ok(Math.abs(hop.lift(hop.takeoff + u) - expected) <= TOLERANCE, `${u}`);
  }
  assert.ok(Math.abs(hop.lift(hop.under) - (G * 0.3 * 0.3) / 8) <= TOLERANCE);
});

test("dips on a cubic of launch speed g f / 2, deepest a third into the compression", () => {
  const hop = ropeSkipHop({ flightDuration: 0.3, period: 0.8 }, 0);
  // Compression is min(takeoff, 0.18) = 0.18 s; deepest 4/27 · v · c.
  const c: number = 0.18;
  const launch: number = (G * 0.3) / 2;
  const deepest: number = -(4 / 27) * launch * c;
  assert.ok(Math.abs(hop.lift(hop.takeoff - c / 3) - deepest) <= TOLERANCE, "before takeoff");
  assert.ok(Math.abs(hop.lift(hop.landed + c / 3) - deepest) <= TOLERANCE, "after landing");
  // Upright, without speed, outside the compression.
  assert.equal(hop.lift(0), -0);
  assert.equal(hop.lift(hop.takeoff - c), -0);
  assert.equal(hop.lift(hop.duration), -0);
  // The ground cubic leaves at the launch speed: a one-sided slope at takeoff.
  const h: number = 1e-7;
  const slope: number = (hop.lift(hop.takeoff) - hop.lift(hop.takeoff - h)) / h;
  assert.ok(Math.abs(slope - launch) <= 1e-5 * launch, `${slope}`);
  // Flight starts from the stance height, continuous with the ground branch.
  assert.equal(hop.lift(hop.takeoff), 0);
});

test("clamps reads before and after the period", () => {
  const hop = ropeSkipHop({}, 0);
  assert.equal(hop.lift(-1), hop.lift(0));
  assert.equal(hop.lift(5), hop.lift(hop.duration));
});

test("caps the compression at the takeoff for a fast cadence", () => {
  // Period 0.4 s, flight 0.3 s: takeoff 0.05 s < 0.18 s.
  const hop = ropeSkipHop({ flightDuration: 0.3, period: 0.4 }, 0);
  const launch: number = (G * 0.3) / 2;
  assert.ok(Math.abs(hop.lift(0.05 / 3 * 2) - -(4 / 27) * launch * 0.05) <= TOLERANCE);
  assert.ok(Math.abs(hop.lift(0) - 0) <= TOLERANCE);
});

test("refuses a flight outside 0.12 to 0.36 s and a period that does not exceed it", () => {
  for (const params of [
    { flightDuration: 0.11 },
    { flightDuration: 0.37 },
    { flightDuration: 0.3, period: 0.3 },
    { flightDuration: 0.3, period: 0.2 },
  ])
    assert.throws(() => ropeSkipHop(params, 0), AutoMovieMotionHumanRefusal, JSON.stringify(params));
  // The adjacent admitted values.
  for (const params of [
    { flightDuration: 0.12 },
    { flightDuration: 0.36 },
    { flightDuration: 0.3, period: 0.31 },
  ])
    assert.doesNotThrow(() => ropeSkipHop(params, 0), JSON.stringify(params));
});

test("refuses a start so late that the phases merge on the film clock", () => {
  // At 2^53 s a few hundredths of a second are below one unit in the last place.
  assert.throws(() => ropeSkipHop({}, 2 ** 53), AutoMovieMotionHumanRefusal);
  assert.doesNotThrow(() => ropeSkipHop({}, 3600));
});
