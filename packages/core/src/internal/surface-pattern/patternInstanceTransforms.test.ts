import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePatternFaceFrame,
  IAutoMoviePatternPlacement,
  IAutoMovieQuaternion,
  IAutoMovieSurfacePatternResult,
} from "@automovie/interface";


import { patternInstanceTransforms } from "./patternInstanceTransforms";

const WALL: IAutoMoviePatternFaceFrame = {
  origin: { x: 0, y: 0, z: 0 },
  u: { x: 1, y: 0, z: 0 },
  v: { x: 0, y: 1, z: 0 },
};

function placement(
  id: string,
  change: Partial<IAutoMoviePatternPlacement>,
): IAutoMoviePatternPlacement {
  return {
    id,
    zone: "field",
    module: "board",
    material: null,
    center: { u: 3, v: 2 },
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
  return {
    id: "wall",
    placements,
    quantities: { zones: [{ zone: "field" }] },
  } as IAutoMovieSurfacePatternResult;
}

function sameRotation(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
): boolean {
  const sign: number =
    actual.x * expected.x +
      actual.y * expected.y +
      actual.z * expected.z +
      actual.w * expected.w <
    0
      ? -1
      : 1;
  return (
    Math.abs(sign * actual.x - expected.x) < 1e-12 &&
    Math.abs(sign * actual.y - expected.y) < 1e-12 &&
    Math.abs(sign * actual.z - expected.z) < 1e-12 &&
    Math.abs(sign * actual.w - expected.w) < 1e-12
  );
}

void test("places a whole module at its centre with module and thickness scale", (): void => {
  const out = patternInstanceTransforms({
    result: result([placement("a", {})]),
    frame: WALL,
    thickness: 0.1,
  });
  assert.deepEqual(out.cut, []);
  const slot = out.transforms[0]!;
  assert.equal(slot.id, "a");
  assert.deepEqual(slot.translation, { x: 3, y: 2, z: 0 });
  assert.deepEqual(slot.scale, { x: 2, y: 1, z: 0.1 });
  assert.ok(sameRotation(slot.rotation, { x: 0, y: 0, z: 0, w: 1 }));
  assert.equal(slot.prototype, undefined);
});

void test("turns the slot about the face normal by the in-plane rotation", (): void => {
  const slot = patternInstanceTransforms({
    result: result([placement("a", { rotationDeg: 90 })]),
    frame: WALL,
    thickness: 0.1,
  }).transforms[0]!;
  assert.ok(
    sameRotation(slot.rotation, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }),
  );
});

void test("returns cut pieces as ids instead of slots", (): void => {
  const out = patternInstanceTransforms({
    result: result([
      placement("a", { cut: "boundary" }),
      placement("b", {}),
      placement("c", { cut: "exclusion" }),
    ]),
    frame: WALL,
    thickness: 0.1,
  });
  assert.deepEqual(out.cut, ["a", "c"]);
  assert.deepEqual(
    out.transforms.map((slot): string => slot.id),
    ["b"],
  );
});

void test("measures a facet zone from the facet anchor and frame", (): void => {
  const slot = patternInstanceTransforms({
    result: result([placement("a", {})]),
    frame: WALL,
    facets: [
      {
        zone: "field",
        anchor: { u: 1, v: 0 },
        frame: {
          origin: { x: 10, y: 0, z: 0 },
          u: { x: 0, y: 0, z: 1 },
          v: { x: 0, y: 1, z: 0 },
        },
      },
    ],
    thickness: 0.1,
  }).transforms[0]!;
  assert.deepEqual(slot.translation, { x: 10, y: 2, z: 2 });
});

void test("draws the prototype of each placement's variant", (): void => {
  const out = patternInstanceTransforms({
    result: result([placement("a", { variant: 1 }), placement("b", {})]),
    frame: WALL,
    thickness: 0.1,
    prototypes: ["plain", "knotted"],
  });
  assert.deepEqual(
    out.transforms.map((slot): string | undefined => slot.prototype),
    ["knotted", "plain"],
  );
  assert.throws(
    () =>
      patternInstanceTransforms({
        result: result([placement("a", { variant: 2 })]),
        frame: WALL,
        thickness: 0.1,
        prototypes: ["plain", "knotted"],
      }),
    /pattern occurrence "a" draws variant 2, which the 2 declared prototypes do not cover/,
  );
});

void test("refuses a thickness that is not positive", (): void => {
  assert.throws(
    () =>
      patternInstanceTransforms({
        result: result([]),
        frame: WALL,
        thickness: 0,
      }),
    /pattern module thickness must be > 0/,
  );
});
