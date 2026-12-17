import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePatternPlacement,
  IAutoMoviePatternTexturing,
  IAutoMovieSurfacePatternResult,
} from "@automovie/interface";


import { patternTextureTransforms } from "./patternTextureTransforms";

function placement(
  id: string,
  change: Partial<IAutoMoviePatternPlacement>,
): IAutoMoviePatternPlacement {
  return {
    id,
    zone: "field",
    module: "board",
    material: null,
    center: { u: 0, v: 0 },
    size: { u: 2, v: 1 },
    rotationDeg: 0,
    grainDeg: 0,
    mirror: false,
    area: 2,
    coverage: 1,
    cut: "none",
    variant: 0,
    outline: [],
    pieces: [],
    punchedArea: 0,
    ...change,
  };
}

function result(
  placements: IAutoMoviePatternPlacement[],
): IAutoMovieSurfacePatternResult {
  return { id: "floor", placements } as IAutoMovieSurfacePatternResult;
}

void test("maps an unturned module onto the whole module sheet", (): void => {
  const out: IAutoMoviePatternTexturing = patternTextureTransforms({
    result: result([placement("a", {})]),
    tile: { u: 2, v: 1 },
    sheet: { kind: "module" },
  });
  assert.deepEqual(out.sheared, []);
  assert.equal(out.transforms.length, 1);
  const transform = out.transforms[0]!;
  assert.equal(transform.id, "a");
  assert.deepEqual(transform.offset, { x: 0, y: 0 });
  assert.deepEqual(transform.scale, { x: 1, y: 1 });
  assert.equal(Math.abs(transform.rotationDeg), 0);
});

void test("flips the U scale of a mirrored piece", (): void => {
  const transform = patternTextureTransforms({
    result: result([placement("a", { mirror: true })]),
    tile: { u: 2, v: 1 },
    sheet: { kind: "module" },
  }).transforms[0]!;
  assert.deepEqual(transform.scale, { x: -1, y: 1 });
  assert.deepEqual(transform.offset, { x: 1, y: 0 });
});

void test("reads the face sheet at the piece centre through the grain", (): void => {
  // Unturned grain: the centre (3, 2) sits (2, 2) from the origin (1, 0), so
  // (1, 2) tiles along the sheet, less half the unit piece on each axis.
  const transform = patternTextureTransforms({
    result: result([placement("a", { center: { u: 3, v: 2 } })]),
    tile: { u: 2, v: 1 },
    sheet: { kind: "face", origin: { u: 1, v: 0 } },
  }).transforms[0]!;
  assert.deepEqual(transform.offset, { x: 0.5, y: 1.5 });
});

void test("turns a square piece by the rotation less the grain", (): void => {
  const transform = patternTextureTransforms({
    result: result([
      placement("a", { size: { u: 1, v: 1 }, rotationDeg: 90, grainDeg: 30 }),
    ]),
    tile: { u: 1, v: 1 },
    sheet: { kind: "module" },
  }).transforms[0]!;
  assert.ok(Math.abs(transform.rotationDeg + 60) < 1e-12);
  assert.ok(Math.abs(transform.scale.x - 1) < 1e-12);
  assert.ok(Math.abs(transform.scale.y - 1) < 1e-12);
});

void test("returns a piece a turn would shear as an id", (): void => {
  // A 2 × 1 piece turned 30 degrees has rows of dot product cos·sin·(4 − 1).
  const out = patternTextureTransforms({
    result: result([
      placement("a", { rotationDeg: 30 }),
      placement("b", { rotationDeg: 90 }),
    ]),
    tile: { u: 1, v: 1 },
    sheet: { kind: "module" },
  });
  assert.deepEqual(out.sheared, ["a"]);
  assert.deepEqual(
    out.transforms.map((transform): string => transform.id),
    ["b"],
  );
});

void test("refuses a tile that is not positive", (): void => {
  assert.throws(
    () =>
      patternTextureTransforms({
        result: result([]),
        tile: { u: 0, v: 1 },
        sheet: { kind: "module" },
      }),
    /pattern texture tile u must be > 0/,
  );
  assert.throws(
    () =>
      patternTextureTransforms({
        result: result([]),
        tile: { u: 1, v: -1 },
        sheet: { kind: "module" },
      }),
    /pattern texture tile v must be > 0/,
  );
});
