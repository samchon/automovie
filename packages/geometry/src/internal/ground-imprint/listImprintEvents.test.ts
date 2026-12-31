import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IImprintEvent } from "./IImprintEvent";
import { listImprintEvents } from "./listImprintEvents";

describe("listImprintEvents", () => {
  test("midpoint motion survives large timestamps and tiny diagonal displacements", () => {
    const start: number = Number.MAX_VALUE / 2;
    const span: number = Number.MAX_VALUE / 4;
    const spacing: number = 1e-200;
    const events: readonly IImprintEvent[] = Array.from(listImprintEvents({
      start, end: start + span,
      surface: (time) => {
        const distance: number = 2 * spacing * ((time - start) / span);
        return { positions: [distance, 0, distance], indices: [] };
      },
    }, 0, spacing));
    const moving = events.filter(({ surface }) => surface !== null);
    assert.equal(moving.length, 5);
    for (let i: number = 0; i < moving.length; ++i)
      assert.ok(Math.abs((moving[i]!.time - start) / span - i / 4) <= 4 * Number.EPSILON);
  });

  test("presses a body that stands still once and then lets it leave", () => {
    const events: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 1, end: 3, surface: () => ({ positions: [0, 0, 0], indices: [] }) }, 4, 0.1));
    assert.deepEqual(events.map(({ time, contact, surface }) => [time, contact, surface === null]), [[1, 4, false], [3, 4, true]]);
  });

  test("lets no point of a moving body pass more than one spacing between two presses", () => {
    const events: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 0, end: 1, surface: (t) => ({ positions: [3 * t * t, 0, 0], indices: [] }) }, 0, 0.1));
    const places: number[] = events.flatMap(({ surface }) => (surface ? [surface.positions[0]!] : []));
    assert.equal(places[0], 0);
    assert.equal(places.at(-1), 3);
    assert.ok(places.every((x: number, i: number): boolean => i === 0 || (x > places[i - 1]! && x - places[i - 1]! <= 0.1)));
  });

  test("presses a body that jumps on both sides of the jump", () => {
    const events: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 0, end: 1, surface: (t) => ({ positions: [t < 0.3 ? 0 : 9, 0, 0], indices: [] }) }, 0, 0.1));
    assert.deepEqual(events.map(({ surface }) => surface?.positions[0]), [0, 9, undefined]);
  });

  test("poses a body only as its events are taken, and each second once", () => {
    // A way of 2^k spacings is halved k times down to steps of one spacing.
    for (const halvings of [6, 7]) {
      const steps: number = 2 ** halvings;
      let poses: number = 0;
      const events: Iterator<IImprintEvent> = listImprintEvents({
        start: 0, end: 1,
        surface: (t) => {
          ++poses;
          return { positions: [steps * t, 0, 0], indices: [] };
        },
      }, 0, 1);
      assert.equal(poses, 0);
      const places: (number | undefined)[] = [events.next().value.surface?.positions[0]];
      assert.equal(poses, 1);
      places.push(events.next().value.surface?.positions[0]);
      // The next press needs the end and one middle for each halving, not the whole track.
      assert.ok(poses <= 2 + halvings, `${poses} poses for the second press`);
      for (let next = events.next(); !next.done; next = events.next())
        places.push(next.value.surface?.positions[0]);
      assert.deepEqual(places, [...Array.from({ length: steps + 1 }, (_, i) => i), undefined]);
      assert.equal(poses, steps + 1);
    }
  });

  test("classifies stationary and moving halves in a single pass without redundant vertex scans (MX36)", () => {
    let reads: number = 0;
    const makeSurface = (x: number) => {
      const coords = [x, 0, 0, x + 1, 0, 0, x, 0, 1];
      const positions = new Proxy(coords, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop, receiver);
        },
      });
      return { positions, indices: [0, 1, 2] };
    };
    // Stationary body: start, mid, end -> 2 half comparisons (from->mid and mid->to) * 2 surfaces * 9 coords = 36 reads (not 72).
    const still: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 0, end: 1, surface: () => makeSurface(0) }, 0, 1));
    assert.equal(still.length, 2);
    assert.equal(reads, 36);

    // Moving within spacing with duplicate middle==end: emits start and middle once, 36 reads (not 72).
    reads = 0;
    const halfMove: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 0, end: 1, surface: (t) => makeSurface(t === 0 ? 0 : 0.4) }, 0, 1));
    assert.deepEqual(halfMove.map(({ surface }) => surface?.positions[0]), [0, 0.4, undefined]);
    assert.ok(reads <= 40, `expected <= 40 reads, got ${reads}`);

    // Control: midpoint exceeding spacing forces subdivision and preserves middle before end.
    const subdivided: readonly IImprintEvent[] = Array.from(listImprintEvents({ start: 0, end: 1, surface: (t) => makeSurface(t * 2.5) }, 0, 1));
    const xs = subdivided.flatMap(({ surface }) => (surface ? [surface.positions[0]!] : []));
    assert.ok(xs.length >= 4);
    assert.equal(xs[0], 0);
    assert.equal(xs.at(-1), 2.5);
    assert.ok(xs.every((v, i) => i === 0 || (v > xs[i - 1]! && v - xs[i - 1]! <= 1)));
  });
});
