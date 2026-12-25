import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listImprintEvents } from "./listImprintEvents";

describe("listImprintEvents", () => {
  test("presses a body that stands still once and then lets it leave", () => {
    const events = listImprintEvents({ start: 1, end: 3, surface: () => ({ positions: [0, 0, 0], indices: [] }) }, 4, 0.1);
    assert.deepEqual(events.map(({ time, contact, surface }) => [time, contact, surface === null]), [[1, 4, false], [3, 4, true]]);
  });

  test("lets no point of a moving body pass more than one spacing between two presses", () => {
    const events = listImprintEvents({ start: 0, end: 1, surface: (t) => ({ positions: [3 * t * t, 0, 0], indices: [] }) }, 0, 0.1);
    const places: number[] = events.flatMap(({ surface }) => (surface ? [surface.positions[0]!] : []));
    assert.equal(places[0], 0);
    assert.equal(places.at(-1), 3);
    assert.ok(places.every((x: number, i: number): boolean => i === 0 || (x > places[i - 1]! && x - places[i - 1]! <= 0.1)));
  });

  test("presses a body that jumps on both sides of the jump", () => {
    const events = listImprintEvents({ start: 0, end: 1, surface: (t) => ({ positions: [t < 0.3 ? 0 : 9, 0, 0], indices: [] }) }, 0, 0.1);
    assert.deepEqual(events.map(({ surface }) => surface?.positions[0]), [0, 9, undefined]);
  });
});
