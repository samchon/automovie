import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLidChord } from "./IHumanLidChord";
import { nearHumanLidMargin } from "./nearHumanLidMargin";
import { openHumanLids } from "./openHumanLids";

/** Points on one margin of an eye. */
const POINTS: number = 24;

/** The margin of an eye once round, by the ellipse angle of its points. */
function chordsOf(length: number, height: number, canthalTilt: number, centre: number, points: number = POINTS): IHumanLidChord[] {
  const eye = { palpebralFissureLength: length, palpebralFissureHeight: height, canthalTilt };
  const { margin } = openHumanLids([centre, 1600, 80], "female", { face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } } });
  const rim = (["upper", "lower"] as const).flatMap((lid) => Array.from({ length: points }, (_, i): AutoMovieVector2Tuple => {
    const share = (1 - AutoMovieGeometryMath.cos(Math.PI * i / points)) / 2;
    const [x, y] = margin(lid === "upper" ? share : 1 - share, lid);
    return [x, y];
  }));
  return rim.map(([x, y], i) => {
    const [end, high] = rim[(i + 1) % rim.length]!;
    const [dx, dy] = [end - x, high - y];
    return { x, y, dx, dy, squared: dx * dx + dy * dy };
  });
}

/** The closest place by reading every chord. */
function nearest(chords: readonly IHumanLidChord[], left: number, up: number): number {
  return Math.min(...chords.map(({ x, y, dx, dy, squared }) => {
    const t = AutoMovieGeometryMath.clampUnitInterval(((left - x) * dx + (up - y) * dy) / squared);
    return AutoMovieGeometryMath.hypot(left - x - t * dx, up - y - t * dy);
  }));
}

test("a walk down the margin finds the place that a reading of every chord finds, from any chord that faces it", (): void => {
  for (const [length, height, tilt, centre] of [[30, 11, 2.4, 31], [24, 9, 12, 29], [34, 8, -7, 33], [31, 12, 0, 32]] as const) {
    const chords = chordsOf(length, height, tilt, centre);
    for (let turn = 0; turn < 72; ++turn) for (const way of [0.3, 1, 1.6]) {
      const angle = Math.PI * turn / 36;
      // An ellipse round the opening, a little outside it up to the brow and the cheek.
      const [left, up] = [
        (length / 2 + 14 * way) * AutoMovieGeometryMath.cos(angle) + 32 - centre, (height / 2 + 14 * way) * AutoMovieGeometryMath.sin(angle),
      ];
      const least = nearest(chords, left, up);
      for (const [start, { x: from, y: base, dx, dy }] of chords.entries()) {
        // The outside of a clockwise line lies on its left hand.
        if (dx * (up - base) - dy * (left - from) <= 0) continue;
        const [x, y] = nearHumanLidMargin(chords, start, left, up);
        assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, y) - least) < 1e-12, JSON.stringify({ length, tilt, left, up, start, least, x, y }));
      }
    }
  }
});

test("a place beside the start reads a few chords of the margin and not all of them", (): void => {
  const chords = chordsOf(30, 11, 2.4, 31);
  let reads: number = 0;
  const counted = new Proxy(chords, { get: (target, key, receiver) => {
    if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
    return Reflect.get(target, key, receiver);
  } });
  for (const [i, { x, y, dx, dy, squared }] of chords.entries()) {
    const size = Math.sqrt(squared);
    for (const far of [0.5, 4, 12]) {
      reads = 0;
      // Square out of the middle of a chord of this clockwise line.
      nearHumanLidMargin(counted, i, x + dx / 2 - far * dy / size, y + dy / 2 + far * dx / size);
      // The chord itself and one neighbour on each side. A reading of all takes 48.
      assert.equal(reads, 3, `chord ${i} at ${far} mm`);
    }
  }
});

test("tilted chords stay convex and their outward normals need only three reads on an off-centre pupil", () => {
  for (const points of [POINTS, 2 * POINTS]) {
    const chords = chordsOf(24, 9, 4, 33, points);
    assert.ok(chords[0]!.x < 0 && chords[points]!.x > 0);
    let reads = 0;
    const counted = new Proxy(chords, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    for (const [i, { x, y, dx, dy, squared }] of chords.entries()) {
      const next = chords[(i + 1) % chords.length]!;
      assert.ok(dx * next.dy < dy * next.dx, JSON.stringify({ points, i, dx, dy, next }));
      const scale = 12 / Math.sqrt(squared);
      const left = x + dx / 2 - scale * dy;
      const up = y + dy / 2 + scale * dx;
      reads = 0;
      const [a, b] = nearHumanLidMargin(counted, i, left, up);
      assert.equal(reads, 3);
      assert.equal(AutoMovieGeometryMath.hypot(a, b), nearest(chords, left, up));
    }
  }
});
