import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { flight } from "./flight";

/** Standard gravity, metres per second squared. */
const G: number = AutoMovieEngineGravity.STANDARD;

/** Whether two seconds agree to a few binary64 rounding units of their size. */
function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= 8 * Number.EPSILON * Math.abs(expected);
}

describe("flight", () => {
  test("lands a rising leap after its ascent and its equal descent", () => {
    // Rising at g/2 m/s from the landing height peaks at 0.5 s and returns at 1 s.
    assert.ok(near(flight(0, G / 2, 0, "swing"), 1));
    assert.ok(near(flight(1, 1, 1, "swing"), 2 / G));
  });

  test("lands a drop from rest after the free-fall time of its height", () => {
    assert.ok(near(flight(G / 2, 0, 0, "swing"), 1));
    // The landing height only shifts the origin: 1.5 m above a 0.4 m landing
    // falls as 1.1 m above the floor.
    assert.ok(near(flight(1.5, 0, 0.4, "swing"), Math.sqrt((2 * 1.1) / G)));
  });

  test("keeps a descending leap's root accurate for a vanishing drop", () => {
    // At 1 m/s down, a 2^-80 m drop lands after 2^-80 s; subtracting the
    // speed from the discriminant root would cancel to zero.
    const tiny: number = 2 ** -80;
    assert.equal(flight(tiny, -1, 0, "swing"), tiny);
    assert.equal(flight(1, -1, 1, "swing"), 0);
  });

  test("refuses a swing whose pelvis is already below the landing", () => {
    assert.throws(
      () => flight(1, 0, 2, "swing"),
      (error: unknown): boolean => {
        assert.ok(error instanceof AutoMovieMotionHumanRefusal);
        assert.equal(error.kind, "base");
        assert.equal(error.axis, "on");
        assert.equal(error.value, "swing");
        assert.equal(error.feasible, null);
        assert.equal(error.reason, "the pelvis at 1.000 m is below the 2.000 m the leap lands at");
        assert.equal(error.fix, "leap from higher in the swing");
        return true;
      },
    );
  });
});
