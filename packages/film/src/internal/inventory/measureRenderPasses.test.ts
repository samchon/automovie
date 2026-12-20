import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRenderSubject } from "@automovie/interface";

import type { IMeasureRenderPassesProps } from "./IMeasureRenderPassesProps";
import { measureRenderPasses } from "./measureRenderPasses";

/** One opaque frame with no attached scene, feed or background draws. */
const subject: IAutoMovieRenderSubject = {
  scene: { id: "sample", name: null, nodes: [], lights: [], cameras: [] },
  models: [],
};

void test("attributes one opaque outline when no caster owns a larger pass", () => {
  const rows: unknown[][] = [];
  const result = measureRenderPasses({
    byId: new Map(), errors: [],
    subject, casters: [], drawCalls: 2, triangles: 3,
    add: (...row: Parameters<IMeasureRenderPassesProps["add"]>): void => { rows.push(row); },
  });
  assert.deepEqual(result, {
    drawCalls: 4, triangles: 6, sceneDraws: 2, sceneTriangles: 3, shadowMaps: 0,
    feeds: { tracks: [], targets: 0, bytes: 0, passes: 0 },
  });
  assert.deepEqual(rows, [
    ["render-pass:outline", "render.pass.outline", "drawCalls", 2, "pass"],
    ["render-pass:outline", "render.pass.outline", "triangles", 3, "pass"],
  ]);
});

void test("counts two depth views and three filter draws without charging an outline again", () => {
  const rows: unknown[][] = [];
  const result = measureRenderPasses({
    byId: new Map(), errors: [],
    subject, casters: [{ light: "key", depthFaces: 2, filterDraws: 3 }],
    drawCalls: 2, triangles: 3,
    add: (...row: Parameters<IMeasureRenderPassesProps["add"]>): void => { rows.push(row); },
  });
  assert.equal(result.shadowMaps, 1);
  assert.equal(result.drawCalls, 9);
  assert.equal(result.triangles, 12);
  assert.deepEqual(rows, [
    ["light:key", "scene.lights[\"key\"]", "shadowMaps", 1],
    ["light:key", "scene.lights[\"key\"]", "drawCalls", 7, "pass"],
    ["light:key", "scene.lights[\"key\"]", "triangles", 9, "pass"],
  ]);
});
