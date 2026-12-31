import { ulps } from "@automovie/config";
import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { extrusionRings } from "./extrusionRings";
import { modelForms } from "./modelForms";
import { rectangularHoles } from "./rectangularHoles";
import { weighedExtrusion } from "./weighedExtrusion";

const rows = [
  { x: -1, y: -1, width: 4, height: 2 },
  { x: 1, y: 1, width: 4, height: 2 },
  { x: 0, y: 0, width: 2, height: 2 },
  { x: 3, y: 1, width: 2, height: 2 },
  { x: -3.5, y: 2.5, width: 1, height: 1 },
];
const plate: IAutoMovieModelShapeExtrusion = {
  type: "extrusion",
  outer: [{ x: -5, y: -5 }, { x: 5, y: -5 }, { x: 5, y: 5 }, { x: -5, y: 5 }],
  holes: [[{ x: -4, y: -4 }, { x: -3, y: -4 }, { x: -3, y: -3 }, { x: -4, y: -3 }]],
  rectangularHoles: rows,
};

function volume(shape: IAutoMovieModelShapeExtrusion, expected: number): void {
  const result = modelForms({ shape, physical: true });
  assert.ok(result.success, JSON.stringify(result));
  const sum = result.value.reduce((total, form) => total + form.volume, 0);
  // Each cut contributes a rounded cell integral and one summation step.
  assert.ok(Math.abs(sum - expected) <= ulps(expected, 64 * result.value.length), String(sum));
}

test("shared sides disappear and overlapping openings cut only their union", () => {
  const cold = extrusionRings(plate);
  assert.equal(cold.rectangularHoles, undefined);
  assert.deepEqual(cold.holes?.map((ring) => ring.length), [4, 8, 4]);
  assert.deepEqual(extrusionRings(cold), cold);
  assert.deepEqual(extrusionRings({ ...plate, rectangularHoles: [...rows].reverse() }), cold);
  // Two strips of width 4 and 5, height 2, and two separate unit holes.
  volume({ ...plate, depth: 2 }, 160);
  volume({ ...plate, course: { along: { pieces: [{ length: 2 }] } } }, 160);
  volume({ ...plate, depth: 2, rectangularHoles: rows.slice(0, 2) }, 166);
  assert.deepEqual(extrusionRings(plate), cold);
  const sized = weighedExtrusion({ ...plate, depth: 2, weight: { density: 3 } }, 1920);
  assert.equal(sized.rectangularHoles, undefined);
  volume(sized, 640);
});

test.each([8, 16])("joins %i computed adjacent rows without internal slivers", (count) => {
  const holes = rectangularHoles(Array.from({ length: count }, (_, i) => ({
    x: 0, y: 0.1 * i, width: 0.3, height: 0.1,
  })));
  assert.equal(holes.length, 1);
  assert.equal(holes[0]!.length, 4);
  assert.equal(Math.min(...holes[0]!.map(({ y }) => y)), -0.05);
  assert.equal(Math.max(...holes[0]!.map(({ y }) => y)), (count - 1) * 0.1 + 0.05);
});

test("a wall, collapsed sides and a point junction cannot define regular openings", () => {
  assert.throws(() => extrusionRings({ ...plate, wall: { thickness: 0.2 } }), /wall or holes/);
  for (const width of [0, -1, Number.MIN_VALUE])
    assert.throws(() => rectangularHoles([{ ...rows[0]!, width }]), /distinct sides/);
  assert.throws(() => rectangularHoles([rows[0]!, { ...rows[1]!, x: 3 }]), /corner/);
});
