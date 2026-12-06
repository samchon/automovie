import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSeatAdvance } from "./preparePhysicalStanceSeatAdvance";

describe("preparePhysicalStanceSeatAdvance", () => {
  // dt 1/120 s reads the load whole and ramps shares by dt / 0.05 = 1/6.
  // Lift 0.005 m unseats, reseat at 0.0025 m, after a 1/60 s dwell; release 2.5% of weight.
  const advance = preparePhysicalStanceSeatAdvance({ weight: 800, dt: 1 / 120 });
  const ground = { load: 100, grounded: true, touching: true };

  test("unseats an edge lifted past the latched relief after the dwell", () => {
    const { seat, entered } = advance({ ...ground, seat: { seated: true, start: 0, relief: 0.01 }, spread: 0.02, t: 1 });
    assert.equal(seat.seated, false);
    assert.equal(seat.start, 1);
    assert.equal(seat.load, 100);
    assert.equal(seat.bearing, 1);
    assert.ok(Math.abs(seat.flat! - 5 / 6) < 1e-15);
    assert.equal(seat.entry, 1);
    assert.equal(entered, false);
  });

  test("holds the seat and its start inside the dwell", () => {
    const { seat } = advance({ ...ground, seat: { seated: true, start: 0.99, relief: 0.01 }, spread: 0.02, t: 1 });
    assert.equal(seat.seated, true);
    assert.equal(seat.start, 0.99);
  });

  test("restarts the dwell when nothing opposes the seat", () => {
    const { seat } = advance({ ...ground, seat: { seated: true, start: 0.5 }, spread: 0.02, t: 1 });
    assert.equal(seat.seated, true);
    assert.equal(seat.start, 1);
  });

  test("reseats under the reseat lift", () => {
    const { seat } = advance({ ...ground, seat: { seated: false, start: 0, relief: 0.01 }, spread: 0.011, t: 1 });
    assert.equal(seat.seated, true);
  });

  test("drops bearing off the ground and leaves under the release load", () => {
    const { seat } = advance({ load: 10, grounded: false, touching: false, seat: { seated: true, start: 0 }, spread: 0, t: 1 });
    assert.equal(seat.bearing, 0);
    assert.equal(seat.entry, 0);
  });

  test("reports the entry after a left foot touches again", () => {
    const { seat, entered } = advance({ ...ground, seat: { seated: true, start: 0, entry: 0 }, spread: 0, t: 1 });
    assert.equal(entered, true);
    assert.ok(Math.abs(seat.entry! - 1 / 6) < 1e-15);
  });
});
