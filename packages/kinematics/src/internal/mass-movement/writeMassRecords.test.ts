import { nrows } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { writeMassRecords } from "./writeMassRecords";

test("a free mass record allocates only the time and centre buffers", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const bodies: Int32Array = Int32Array.of(2);
  const world: IMassWorld = {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity: { x: 0, y: -8, z: 0 }, fall: 8, tolerance: 1e-6, near: 0, fine: 0, close: 1e-6,
  };
  const seconds: number[] = Array.from({ length: 257 }, (_, i) => i / 256);
  for (const law of ["borne", "free"] as const) {
    const stretch: IMassStretch = {
      begin: 0, end: 1, joins: [], pushes: [], holders: law === "borne" ? [1] : [], law,
      source: { phase: 0, interval: { start: 0, end: 1 }, mass: 2, contacts: [], applied: [], inner: null },
    };
    let allocated: number | undefined;
    const before: number = process.memoryUsage().arrayBuffers;
    const [record] = writeMassRecords(bodies, [stretch], {
      seconds,
      read: (second) => {
        allocated ??= process.memoryUsage().arrayBuffers - before;
        return { place: { x: second, y: 1, z: 0 }, rate: { x: 1, y: 0, z: 0 } };
      },
    }, world, () => ({ force: zero, moment: zero }));
    const { centre, load } = record!;
    assert.ok(nrows([evaluateStagedCurve(centre, 0.75)], [[0.75, 1, 0]], 1e-6));
    if (law === "borne") {
      assert.ok(load);
      assert.ok(nrows([
        evaluateStagedCurve(load.force, 0.5), evaluateStagedCurve(load.moment, 0.5),
      ], [[0, 16, 0], [0, 0, 0]], 1e-6));
    } else {
      assert.equal(load, null);
      assert.ok(allocated! <= centre.times.byteLength + centre.coefficients.byteLength, String(allocated));
    }
  }
});

test.each([[16, 8], [32, 8], [1, 131072]] as const)(
  "ordered mass stretches visit their knots linearly and keep both rates at a cut (%i by %i)",
  (count, parts): void => {
    const zero = { x: 0, y: 0, z: 0 };
    let visits: number = 0;
    const seconds: number[] = Array.from({ length: count * parts + 1 }, (_, i) => i / parts);
    if (count > 1)
      for (let i: number = 0; i < seconds.length; ++i)
        Object.defineProperty(seconds, i, { get: () => { ++visits; return i / parts; } });
    const stretches: IMassStretch[] = Array.from({ length: count }, (_, phase) => ({
      begin: phase, end: phase + 1, joins: [], pushes: [], holders: [], law: "free",
      source: { phase, interval: { start: phase, end: phase + 1 }, mass: 1, contacts: [], applied: [], inner: null },
    }));
    const records = writeMassRecords(Int32Array.of(0), stretches, {
      seconds,
      read: (second, side) => ({
        place: { ...zero, x: Math.abs(second - 1) },
        rate: { ...zero, x: second < 1 || (second === 1 && side === "left") ? -1 : 1 },
      }),
    }, {
      frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: zero, tolerance: 1e-6, near: 1e-10,
    }, () => ({ force: zero, moment: zero }));
    for (const [index, { centre }] of records.entries()) {
      assert.equal(centre.times.length, parts + 1);
      assert.ok(centre.times.every((second, part) => second === index + part / parts));
      for (const second of [index, index + 1])
        assert.equal(evaluateStagedCurve(centre, second, 1)[0], index === 0 ? -1 : 1);
    }
    assert.ok(visits <= 2 * seconds.length + 2 * count, String(visits));
  },
);

test("a short mass record keeps constant velocity without inventing a horizontal force", (): void => {
  const begin = 1;
  const end = begin + 4 * Number.EPSILON;
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  for (const [origin, speed] of [[1, 0.125], [1e9, 0.25], [0, 2]] as const) {
    const [record] = writeMassRecords(
      Int32Array.of(0),
      [{
        begin, end, joins: [], pushes: [], holders: [1], law: "borne",
        source: { phase: 0, interval: { start: begin, end }, mass: 70, contacts: [], applied: [], inner: null },
      }],
      {
        seconds: [begin, end],
        read: (second) => ({
          place: { x: origin + speed * (second - begin), y: 1, z: 0 },
          rate: { x: speed, y: 0, z: 0 },
        }),
      },
      {
        frame: prepareLevelFrame(up), gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-6, near: 0,
      },
      () => ({ force: zero, moment: zero }),
    );
    assert.ok(record?.load);
    const value = new Float64Array(3);
    const rate = new Float64Array(3);
    for (const second of [begin, (begin + end) / 2, end]) {
      const side = second === end ? "left" : "right";
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.centre, second, side, value, rate);
      assert.equal(value[0], origin + speed * (second - begin));
      assert.equal(rate[0], speed);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load.force, second, side, value);
      assert.deepEqual(Array.from(value), [0, 70 * 9.81, 0]);
    }
  }
});
