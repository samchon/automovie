import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { extrusionRings } from "./extrusionRings";
import { gridHoles } from "./gridHoles";
import { weighedExtrusion } from "./weighedExtrusion";

const grid = { rings: 2, radius: 0.125, pitch: 0.5, segments: 8 };
const plate: IAutoMovieModelShapeExtrusion = {
  type: "extrusion", holeGrid: grid,
  outer: [{ x: -2, y: -2 }, { x: 2, y: -2 }, { x: 2, y: 2 }, { x: -2, y: 2 }],
};

function volume(shape: IAutoMovieModelShapeExtrusion): number {
  const built = AutoMovieGeometryModel.buildForms({ shape, physical: true });
  assert.ok(built.success, JSON.stringify(built.success || built.errors));
  return built.value.reduce((sum, cell) => sum + cell.volume, 0);
}

test("a circular patch numbers holes by column after the authored holes, including the centre alone", () => {
  const center = { x: 0.25, y: -0.25 };
  const single = gridHoles({ ...grid, center, rings: 0 });
  assert.equal(single.length, 1);
  assert.deepEqual(single[0]![0], { x: center.x + grid.radius, y: center.y });
  const rows = gridHoles({ ...grid, center });
  assert.deepEqual(rows.map(([p]) => [(p!.x - grid.radius - center.x) / grid.pitch, (p!.y - center.y) / grid.pitch]), [
    [-2, 0], [-1, -1], [-1, 0], [-1, 1],
    [0, -2], [0, -1], [0, 0], [0, 1], [0, 2],
    [1, -1], [1, 0], [1, 1], [2, 0],
  ]);
  const explicit = [{ x: 1.5, y: 1.5 }, { x: 1.6, y: 1.5 }, { x: 1.5, y: 1.6 }];
  const expanded = extrusionRings({ ...plate, holes: [explicit] });
  assert.equal(expanded.holes![0], explicit);
  assert.deepEqual(expanded.holes!.slice(1), gridHoles(grid));
  assert.deepEqual(extrusionRings(expanded), expanded);
});

test("the same octagonal openings are absent from straight, swept and weighed solids", () => {
  const depth = 0.25;
  const expected = (16 - 13 * 2 * Math.SQRT2 * grid.radius ** 2) * depth;
  assert.ok(Math.abs(volume({ ...plate, depth }) - expected) < 1e-12);
  assert.ok(Math.abs(volume({ ...plate, course: { along: { pieces: [{ length: depth }] } } }) - expected) < 1e-12);
  const sized = weighedExtrusion({ ...plate, depth, weight: { density: 2 } }, 8 * expected);
  assert.equal(sized.holes!.length, 13);
  assert.ok(Math.abs(volume(sized) - 4 * expected) < 1e-12);
});

test("a grid rejects malformed counts, unrepresentable coordinates and a wall before materialization", () => {
  for (const invalid of [
    { rings: -1 }, { rings: 0.5 }, { rings: 2 ** 31 }, { segments: 2 }, { segments: 3.5 },
    { segments: 2 ** 31 }, { pitch: 0 }, { radius: -1 }, { pitch: Number.MAX_VALUE },
  ]) assert.throws(() => gridHoles({ ...grid, ...invalid }), RangeError);
  assert.throws(() => extrusionRings({ ...plate, wall: { thickness: 0.1 } }), /wall/);
});
