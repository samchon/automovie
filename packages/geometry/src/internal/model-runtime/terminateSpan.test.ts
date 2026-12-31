import { vclose } from "@automovie/config";
import type { IAutoMovieModelShapePath, IAutoMovieModelShapeStrut } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { identity } from "../rigid-transforms/transform/identity";
import { ModelIssues } from "./ModelIssues";
import { terminateSpan } from "./terminateSpan";

test("both rays use the original span and meet displaced curved walls at their first entry", () => {
  const strut: IAutoMovieModelShapeStrut = {
    type: "strut", radius: 0.025, surfaceEnds: { from: "left", to: "right" },
    from: { part: null, offset: { x: -1 } }, to: { part: null, offset: { x: 1 } },
  };
  for (const r of [0.125, 1, 2]) {
    const result = terminateSpan(strut, (name) => ({
      frame: { ...identity(), translation: { x: name === "left" ? -4 : 4, y: 0.6 * r, z: 0 } },
      forms: [primitiveForm({ type: "sphere", radius: r })],
    }));
    assert.ok(Math.abs(result.from.offset!.x! - (-4 + 0.8 * r)) < 1e-13);
    assert.ok(Math.abs(result.to.offset!.x! - (4 - 0.8 * r)) < 1e-13);
    assert.equal(result.surfaceEnds, undefined);
    assert.deepEqual(strut.surfaceEnds, { from: "left", to: "right" });
  }
});

test("a path ends against the nearer cell before the corner is rounded", () => {
  const path: IAutoMovieModelShapePath = {
    type: "path", radius: 0.05, surfaceEnds: { to: "wall" }, bendRadius: 0.25,
    points: [{ x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 6, z: 0 }],
  };
  const result = terminateSpan(path, () => ({
    frame: identity(),
    forms: [6, 3].map((y) => primitiveForm({ type: "sphere", radius: 1 }, {
      ...identity(), translation: { x: 0, y, z: 0 },
    })),
  }));
  const point = result.points.at(-1)!;
  assert.ok("x" in point && vclose(point, { x: 0, y: 2, z: 0 }, 1e-13));
  assert.equal(result.bendRadius, 0.25);
  assert.equal(path.points.length, 3);
});

test("a missing surface and a missed ray both name their ends in course order", () => {
  const issues = new ModelIssues();
  assert.throws(() => terminateSpan({
    type: "path", radius: 0.05, surfaceEnds: { from: "absent", to: "wall" },
    points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
  }, (name) => {
    if (name === "absent") throw new RangeError("Missing wall.");
    return {
      frame: { ...identity(), translation: { x: 0, y: 5, z: 0 } },
      forms: [primitiveForm({ type: "sphere", radius: 1 })],
    };
  }, { issues, path: ["shape"] }), (error) => error === issues);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [
    ["shape", "surfaceEnds", "from"], ["shape", "surfaceEnds", "to"],
  ]);
});
