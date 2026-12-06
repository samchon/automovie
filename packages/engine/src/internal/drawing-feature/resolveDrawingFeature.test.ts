import type { AutoMovieDrawingFeatureKind, IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFeature, IAutoMovieDrawingFeatureResolution, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { resolveDrawingFeature } from "./resolveDrawingFeature";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const SHIFT: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1];
const FLAT: number[] = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const ENVIRONMENT = { id: "env" } as IAutoMovieBuiltEnvironment;
// One triangle placed at (1, 0, 0), (2, 0, 0) and (1, 1, 0).
const DESIGN = {
  elements: [
    { id: "box", model: "m" },
    { id: "bare", model: null },
    { id: "ext", model: "runtime" },
    { id: "flat", model: null },
  ],
  matrices: [SHIFT, IDENTITY, IDENTITY, FLAT],
  models: [{ id: "m", parts: [{ id: "p" }] }],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [{ a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 0 } }],
} as unknown as IAutoMovieDrawingDesignIndex;
const resolve = (kind: AutoMovieDrawingFeatureKind, index: number, fields: Partial<IAutoMovieDrawingFeature> = {}): IAutoMovieDrawingFeatureResolution =>
  resolveDrawingFeature(ENVIRONMENT, { element: "box", part: null, kind, index, count: null, ...fields }, DESIGN);
const near = (actual: { x: number; y: number; z: number } | null, x: number, y: number, z: number): boolean =>
  actual !== null && Math.abs(actual.x - x) < 1e-12 && Math.abs(actual.y - y) < 1e-12 && Math.abs(actual.z - z) < 1e-12;

void test("resolves an element axis from its placement", (): void => {
  assert.deepEqual(resolve("axis", 0), {
    status: "resolved",
    point: { x: 1, y: 0, z: 0 },
    direction: { x: 1, y: 0, z: 0 },
    count: 3,
    reason: null,
  });
});

void test("refuses an axis index, count or collapsed scale", (): void => {
  assert.equal(resolve("axis", 3).reason, 'element "box" axis index must be 0, 1 or 2, but was 3');
  assert.deepEqual([resolve("axis", 0, { count: 4 }).reason, resolve("axis", 0, { count: 4 }).count], [
    'element "box" has 3 axes, but the target was authored against 4',
    3,
  ]);
  assert.equal(resolve("axis", 0, { element: "flat" }).reason, 'element "flat" axis 0 is collapsed by its own scale, so it has no direction');
});

void test("resolves the welded centroid, a vertex, an edge and a face", (): void => {
  const centroid: IAutoMovieDrawingFeatureResolution = resolve("centroid", 0);
  assert.ok(near(centroid.point, 4 / 3, 1 / 3, 0));
  assert.equal(centroid.count, 1);
  // Vertices sort (1, 0, 0), (1, 1, 0), (2, 0, 0).
  assert.deepEqual([resolve("vertex", 1).point, resolve("vertex", 1).count], [{ x: 1, y: 1, z: 0 }, 3]);
  const edge: IAutoMovieDrawingFeatureResolution = resolve("edge", 1);
  assert.deepEqual([edge.point, edge.direction, edge.count], [{ x: 1.5, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 3]);
  const face: IAutoMovieDrawingFeatureResolution = resolve("face", 0);
  assert.ok(near(face.point, 4 / 3, 1 / 3, 0));
  assert.equal(face.count, 1);
});

void test("reports a stale target with its reason", (): void => {
  assert.equal(resolve("vertex", 0, { element: "nope" }).reason, 'built environment "env" has no element "nope"');
  assert.equal(resolve("vertex", 0, { element: "bare" }).reason, 'element "bare" has no model, so it carries no "vertex" feature');
  assert.equal(
    resolve("vertex", 0, { element: "ext" }).reason,
    'element "ext" cites runtime model "runtime", whose geometry this design does not carry',
  );
  assert.equal(resolve("vertex", 0, { part: "q" }).reason, 'model "m" has no part "q"');
  assert.equal(resolve("centroid", 1).reason, 'element "box" centroid index must be 0, but was 1');
  assert.equal(resolve("centroid", 0, { count: 2 }).reason, 'element "box" has 1 centroid, but the target was authored against 2');
  assert.equal(resolve("vertex", 0, { count: 4 }).reason, 'element "box" now has 3 vertex features, but the target was authored against 4');
  assert.equal(resolve("face", 1).reason, 'element "box" face index 1 is outside its 1 face features');
});
