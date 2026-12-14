
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { LEG_RISE_RESOLVED } from "./LEG_RISE_RESOLVED";
import { WALK_LEG_RISE_REACHED } from "./WALK_LEG_RISE_REACHED";
import { prepareWalkLegRise } from "./prepareWalkLegRise";

/**
 * A room reader that counts its readings.
 */
function counted(room: (degrees: number) => number): {
  room: (degrees: number) => number;
  reads: () => number;
} {
  let reads: number = 0;
  return {
    room: (degrees: number): number => {
      ++reads;
      return room(degrees);
    },
    reads: (): number => reads,
  };
}

describe("prepareWalkLegRise", () => {
  test("keeps an asked pitch whose room is at least the width, reading it once", () => {
    const reader = counted((degrees: number): number => 4 - degrees);
    const rise = prepareWalkLegRise(2, true);
    assert.equal(rise(reader.room, -1), -1);
    assert.equal(reader.reads(), 1);
  });

  test("rises a monotone room to the pitch that keeps none, from the kept side", () => {
    // room(d) = -2 - d / 2 keeps no room at d = -4 and more below it.
    const room = (degrees: number): number => -2 - degrees / 2;
    const pitch: number = prepareWalkLegRise(0, false)(room, 0);
    assert.ok(pitch <= -4, `${pitch}`);
    assert.ok(-4 - pitch <= LEG_RISE_RESOLVED, `${pitch}`);
    assert.ok(room(pitch) >= 0);
  });

  test("searches the kept room past the room's first dip", () => {
    // The room falls from -2.5 at the asked pitch to -3 at -5 degrees and
    // then grows, keeping none at -5 - sqrt(150) degrees.
    const root: number = -5 - Math.sqrt(150);
    const pitch: number = prepareWalkLegRise(0, true)(
      (degrees: number): number => 0.02 * (degrees + 5) ** 2 - 3,
      0,
    );
    assert.ok(pitch <= root, `${pitch} against ${root}`);
    assert.ok(root - pitch <= LEG_RISE_RESOLVED, `${pitch} against ${root}`);
  });

  test("rounds the onset over the width on a minimum-jerk weight", () => {
    // A room of half the width moves the foot part of the way to the pitch
    // that keeps the rounded room, never past it.
    const room = (degrees: number): number => 1 - degrees / 2;
    const asked: number = prepareWalkLegRise(2, true)(room, 0);
    assert.ok(asked < 0 && asked > -2, `${asked}`);
    assert.equal(prepareWalkLegRise(2, true)(room, -2), -2);
  });

  test("raises an unstandable asked pitch to the least standable rise", () => {
    // The leg stands only at -2 degrees or lower, where the room is ample.
    const pitch: number = prepareWalkLegRise(1, true)(
      (degrees: number): number => (degrees <= -2 ? 10 : -Infinity),
      0,
    );
    assert.ok(pitch <= -2, `${pitch}`);
    assert.ok(-2 - pitch <= WALK_LEG_RISE_REACHED, `${pitch}`);
  });

  test("takes a certified reach boundary in place of its own bisection", () => {
    const pitch: number = prepareWalkLegRise(1, true)(
      (degrees: number): number => (degrees <= -2 ? 10 : -Infinity),
      0,
      undefined,
      (): number => -2.5,
    );
    assert.equal(pitch, -2.5);
  });

  test("returns the steepest pitch where even it cannot stand", () => {
    assert.equal(prepareWalkLegRise(1, true)((): number => -Infinity, 0), -75);
  });

  test("keeps a reachable interior arc when both limiting pitches miss", (): void => {
    // The ankle crosses the reach sphere twice. From a flat start it enters
    // at -20 degrees, then leaves again at -40 degrees.
    const pitch: number = prepareWalkLegRise(1, true)(
      (degrees: number): number =>
        degrees >= -40 && degrees <= -20 ? 10 : -Infinity,
      0,
      undefined,
      (): number => -20,
    );
    assert.equal(pitch, -20);
  });
});
