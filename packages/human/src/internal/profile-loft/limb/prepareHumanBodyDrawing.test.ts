import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";

/** An upright cylinder whose first row would sink to a radius of 5 mm without the floor. */
function fixture() {
  const reads: number[] = [];
  const tube: IHumanLimbTube = {
    girdle: 50, reach: { root: 0, from: -0.2, to: 0.2, depth: 1, upright: true },
    frame: (p) => ({ origin: [0, 100 * p, 0], along: [0, 1, 0], front: [0, 0, 1], side: [1, 0, 0] }),
    at: (p, turn) => {
      reads.push(p);
      const angle: number = turn * Math.PI / 180;
      return [50 * AutoMovieGeometryMath.cos(angle), 100 * p, 50 * AutoMovieGeometryMath.sin(angle)];
    },
    bearing: ([x, , z]) => ({ out: [x / 50, 0, z / 50], direction: 0 }),
    over: () => assert.fail("No surface query is needed."),
    placeOf: () => assert.fail("No projection is needed."),
  };
  const trunk: IHumanTrunk = {
    tube, way: [], neck: { at: tube.at }, form: { stations: [], swellings: {}, reach: tube.reach },
  };
  const draw = prepareHumanBodyDrawing({ stature: 1650 } as Parameters<typeof prepareHumanBodyDrawing>[0]);
  return { draw, trunk, tube, reads };
}

test("swapping the two clearances reflects the floor and leaves the central seam and all upper rows alone", (): void => {
  const { draw, trunk, tube, reads } = fixture();
  const left = { tube, clear: 5, tapes: [] };
  const right = { tube, clear: 12, tapes: [] };
  const a = draw.torso(trunk, left, right);
  const count = reads.length;
  const b = draw.torso(trunk, right, left);
  assert.equal(reads.length, 2 * count);
  assert.equal(reads.filter((p) => p === 0).length, 2 * 37);
  assert.ok(Math.abs(a.rows[0]![18]![0] - 14.18) < 1e-10);
  assert.ok(Math.abs(a.rows[0]![54]![0] + 21.18) < 1e-10);
  for (const [i, row] of a.rows.entries()) {
    for (const [k, [x, y, z]] of row.entries()) {
      const [u, v, w]: AutoMovieVector3Tuple = b.rows[i]![(row.length - k) % row.length]!;
      assert.ok(x + u === 0 && y === v && z === w);
    }
    if (row[0]![1] >= 0) assert.deepEqual(row, b.rows[i]);
  }
});

test("an upright thigh stops at its first complete station below the cut, without a foot or cap", (): void => {
  const { draw, tube, reads } = fixture();
  const leg = { tube: { ...tube, frame: (p: number) => tube.frame(-p),
    at: (p: number, turn: number) => tube.at(-p, turn) }, clear: 5, tapes: [0, 0.1, 0.2] };
  const thigh = draw.thigh(leg, -5);
  assert.ok(thigh);
  assert.equal(thigh.end, undefined);
  assert.equal(thigh.rows.at(-1)![0]![1], -10);
  assert.ok(reads.every((p) => p >= -0.1));
  reads.length = 0;
  assert.equal(draw.thigh(leg, -30), null);
  assert.deepEqual(reads, []);
});
