import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLevelFrame } from "./prepareLevelFrame";
import { writeMassRecords } from "./writeMassRecords";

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
        frame: prepareLevelFrame(up), gravity: { x: 0, y: -9.81, z: 0 }, fall: 9.81,
        tolerance: 1e-6, near: 0, close: 1e-6,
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
