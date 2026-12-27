import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import { easeLoads } from "./easeLoads";

/** Rise for 0.2 s from rest to 1.962 m/s, then fall freely. */
function leave(first: number) {
  const fall = 9.81;
  const up = (y: number) => ({ x: 0, y, z: 0 });
  const stretches = (["borne", "free"] as const).map((law, phase): IMassStretch => {
    const [begin, end] = phase ? [0.2, 0.6] as const : [0, 0.2] as const;
    return {
      law, begin, end, holders: [], pushes: [], joins: [],
      source: {
        phase, interval: { start: begin, end }, mass: 20, applied: [], inner: null,
        contacts: phase ? [] : [{ moves: null, at: {
          relation: 0, corners: [up(0)], normal: up(1), friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        } }],
      },
    };
  });
  const jerk = 2 * (fall - first) / 0.2;
  const rise = (t: number) => 0.42 + t * t * (first / 2 + t * jerk / 6);
  const read = (second: number): IMassPoint => {
    const t = second - 0.2;
    return t <= 0
      ? { place: up(rise(second)), rate: up(second * (first + second * jerk / 2)) }
      : { place: up(rise(0.2) + t * (1.962 - t * fall / 2)), rate: up(1.962 - t * fall) };
  };
  const eased = easeLoads(
    { stretches, wants: [], end: null, base: null }, { fall, near: 1e-9, tolerance: 0.001 },
    [[], []], { seconds: [0, 0.2, 0.6], read }, [false, false],
  );
  return { read, eased };
}

test("the load taken from a lighter part of the push stays within what it bears", () => {
  const { read, eased } = leave(-4.62);
  // Without a shorter run the correction at 0.04 s takes 11.35 N/kg
  // from 10.962 N/kg of support. This part of the rise must stay intact.
  for (const second of [0, 0.04, 0.2, 0.4])
    assert.deepEqual(eased.read(second, "right"), read(second));
  assert.ok(eased.read(0.15, "right").place.y < read(0.15).place.y);
});

test("a push that already bears the full correction keeps all five pieces", () => {
  const { read, eased } = leave(-2);
  const correction = 3 * 9.81 + 2 - (2 * (9.81 + 2)) / 8192;
  // At two fifths from the edge the displacement is 4/225 and its rate is zero.
  const point = eased.read(0.12, "right");
  assert.ok(Math.abs(point.place.y - read(0.12).place.y + correction * (0.2 * 0.2) * 4 / 225) < 1e-12);
  assert.ok(Math.abs(point.rate.y - read(0.12).rate.y) < 1e-12);
});
