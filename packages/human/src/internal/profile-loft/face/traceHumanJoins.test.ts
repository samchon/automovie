import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanSkinGenerator } from "./humanSkinGenerator";
import { intersectHumanSkinStrip } from "./intersectHumanSkinStrip";
import { traceHumanConchaJoin } from "./traceHumanConchaJoin";

test("a chord reaches the ruled saddle at xy in either direction and respects the closing span", () => {
  const cross = intersectHumanSkinStrip({
    detail: 1,
    rows: [
      [[0, 0, 0], [1, 0, 0], [1, 0, 3], [0, 0, 3]],
      [[0, 1, 0], [1, 1, 1], [1, 1, 3], [0, 1, 3]],
    ],
  });
  for (const sign of [-1, 1]) {
    const hit = cross([0.25, 0.6, -sign], [0.25, 0.6, sign])!;
    assert.ok(AutoMovieGeometrySolidVector.distance(hit.point, [0.25, 0.6, 0.15]) < 1e-12);
    assert.ok(Math.abs(hit.station - 0.6) < 1e-12);
    assert.ok(Math.abs(hit.share - 0.25 / 4) < 1e-12);
    const first = cross([0.25, 0.6, -4 * sign], [0.25, 0.6, 4 * sign])!;
    assert.ok(Math.abs(first.point[2] - (sign > 0 ? 0.15 : 3)) < 1e-12);
  }
  const seam = cross([-1, 0.5, 1], [0.5, 0.5, 1])!;
  assert.ok(Math.abs(seam.share - (3 + 2 / 3) / 4) < 1e-12);
  // On x + y = 1, xy = 3/16 at x = 1/4 and x = 3/4 on the same cell.
  const a: AutoMovieVector3Tuple = [0.1, 0.9, 3 / 16];
  const b: AutoMovieVector3Tuple = [0.9, 0.1, 3 / 16];
  assert.ok(Math.abs(cross(a, b)!.point[0] - 0.25) < 1e-12);
  assert.ok(Math.abs(cross(b, a)!.point[0] - 0.75) < 1e-12);
  assert.equal(cross([0.25, 0.6, -1], [0.25, 0.6, 0.149]), undefined);
  assert.equal(cross([-0.01, 0.6, -1], [-0.01, 0.6, 1]), undefined);
});

function circle(count: number, radius: number, at: (x: number, y: number) => AutoMovieVector3Tuple) {
  return Array.from({ length: count }, (_, i) => {
    const turn = 2 * Math.PI * i / count;
    return at(radius * AutoMovieGeometryMath.sin(turn), -radius * AutoMovieGeometryMath.cos(turn));
  });
}

// Incline the floor and tilt the eccentric bore through it. Neither
// the bore nor the floor has a constant station at the intersection.
const floor: IHumanSkinSketch = {
  detail: 1, start: [0, 0, 0],
  rows: Array.from({ length: 8 }, (_, i) => circle(24, i + 1, (x, y) => [x, y, 0.1 * (x - y)])),
};
function bore(offset: number): IHumanSkinSketch {
  const centre = (z: number): AutoMovieVector3Tuple => [offset + 0.06 * z, -0.35, z];
  return {
    detail: 1, start: centre(-4), end: centre(4),
    rows: [-3, -2, -1, 0, 1, 2].map((z) =>
      circle(16, 2, (x, y) => AutoMovieGeometrySolidVector.add(centre(z), [x, y, 0]))),
  };
}

test.each([12, 24])("all %i oblique entrance sites lie on both surfaces in either winding", (count) => {
  const canal = bore(0.3);
  const columns = Float64Array.from({ length: count }, (_, i) => 24 * i / count);
  for (const order of [columns, columns.slice().reverse()]) {
    for (const right of [false, true]) {
      const join = traceHumanConchaJoin(floor, canal, order, right);
      assert.deepEqual(join.notes, []);
      const stations = join.bore[0]!.map((s) => s.station);
      assert.ok(Math.min(...stations) < 3 && Math.max(...stations) > 3);
      for (const [i, site] of join.bore[0]!.entries()) {
        const [x, y, z] = site.point;
        const local: AutoMovieVector3Tuple = [right ? -x : x, y, z];
        assert.ok(Math.abs(z - 0.1 * (local[0] - y)) < 1e-10);
        assert.ok(AutoMovieGeometrySolidVector.distance(local, humanSkinGenerator(canal, 16 * site.share)(site.station)) < 1e-10);
        assert.equal(join.floor[0]![i]!.station, 7);
        for (const rows of [join.floor, join.bore])
          for (let r = 1; r < rows.length; ++r)
            assert.ok(rows[r - 1]![i]!.station > rows[r]![i]!.station);
        assert.equal(join.bore.at(-1)![i]!.station, 0);
      }
      assert.deepEqual(join.apex, [right ? -canal.start![0] : canal.start![0], -0.35, -4]);
    }
  }
});

test("a missing entrance and a reversal on both charts remain construction findings", () => {
  const columns = Float64Array.from({ length: 12 }, (_, k) => 2 * k);
  const absent = traceHumanConchaJoin(floor, bore(40), columns, true);
  assert.equal(absent.notes.filter((note) => note.node === "earCanal.right").length, columns.length);
  columns[2] = 6;
  columns[3] = 4;
  const reversed = traceHumanConchaJoin(floor, bore(0.3), columns, false);
  assert.ok(reversed.notes.some((note) => note.contract === "the concha and canal turn together"));
});
