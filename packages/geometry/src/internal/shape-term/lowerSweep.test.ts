import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { readCourse } from "../model-form/readCourse";

test("keeps its frame through an inflection on a hollow branch", () => {
  const along = { pieces: [{ radius: 0.03, turn: 45 }, { radius: 0.03, turn: -45 }] };
  const line = readCourse({ along });
  const a = line.pieces[0]!.at(1);
  const b = line.pieces[1]!.at(0);
  assert.deepEqual(a.centre, b.centre);
  for (const corner of [{ x: 0.01, y: 0 }, { x: 0, y: 0.01 }])
    assert.deepEqual(a.locate(corner), b.locate(corner));
  for (const segments of [4, 8]) {
    const read = (radius: number) => AutoMovieGeometryModel.buildForms({
      physical: true,
      shape: {
        type: "extrusion", course: { along, segments }, wall: { thickness: 0.002 },
        outer: Array.from({ length: 8 }, (_, i) => ({
          x: radius * Math.cos(Math.PI * i / 4), y: radius * Math.sin(Math.PI * i / 4),
        })),
      },
    });
    const branch = read(0.01);
    assert.ok(branch.success && branch.value.length > 0);
    const tight = read(0.035);
    assert.ok(!tight.success && tight.value?.length);
    assert.ok(tight.errors.some((error) => error.segments.includes("course")));
    const restored = read(0.01);
    assert.ok(restored.success);
    assert.equal(restored.value.length, branch.value.length);
    assert.deepEqual(restored.value.map((form) => form.volume), branch.value.map((form) => form.volume));
  }
});
