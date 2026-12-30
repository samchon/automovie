import type { IAutoMovieModelShapeRing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureFinishCell } from "../drawing-finish/measureFinishCell";
import { modelForms } from "../model-form/modelForms";
import { roundSegments } from "../model-form/roundSegments";
import { matchFormingShape } from "./matchFormingShape";

test("ring forming rows and finishes use the sampled radius of the rest meridian", () => {
  const arc = {
    center: { x: 0.3, y: 0 }, radii: { x: 0.1, y: 0.05 }, from: 45, to: 405,
  };
  const own: IAutoMovieModelShapeRing = {
    type: "ring", profile: [{ ...arc, segments: 4 }], arc: { from: 0, to: 90 },
  };
  const target: IAutoMovieModelShapeRing = {
    ...own, profile: [{ ...arc, radii: { x: 0.2, y: 0.1 } }],
  };
  const radius = 0.3 + 0.1 * Math.SQRT1_2;
  const segments = roundSegments(radius, 90, { from: 0 });
  const matched = matchFormingShape(target, own);
  assert.ok(matched.type === "ring");
  assert.equal(matched.segments, segments);
  const first = matched.profile[0]!;
  assert.ok("center" in first);
  assert.equal(first.segments, 4);
  const result = modelForms({ shape: own, physical: true });
  assert.ok(result.success);
  assert.equal(result.value.length, segments);
  const pieces = result.value.map(({ geometry, frame }) => ({ geometry, transform: frame }));
  const cell = measureFinishCell(pieces, own);
  assert.ok(Math.abs(cell.half.x - radius) <= Number.EPSILON);
  assert.equal(cell.half.z, cell.half.x);
  assert.equal(cell.middle.x, 0);
  assert.equal(cell.middle.z, 0);
  assert.deepEqual(matchFormingShape({ ...own, segments: 10 }, own), { ...own, segments: 10 });
});
