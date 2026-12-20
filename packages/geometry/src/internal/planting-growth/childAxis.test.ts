import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { childAxis } from "./childAxis";

const seededValue = AutoMovieGeometryMath.seededValue;

function recipe(gravitropism: number, directionJitter: number): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    seed: 9,
    structure: {
      levels: 2,
      axis: { x: 0, y: 1, z: 0 },
      length: 1,
      radius: 0.05,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [{ id: "a", direction: { x: 1, y: 0, z: 0 }, offset: 1 }],
      directionJitter,
      lengthJitter: 0,
      gravitropism,
    },
    growth: { stage: 1, onset: 0 },
    pruning: { kind: "none" },
    foliage: null,
    budget: { maxBranches: 10, maxLeaves: 0 },
  };
}

function assertAxis(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(nclose(actual[key], expected[key], 1e-15), `${key} = ${actual[key]}`);
}

const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("reads a local direction in the parent's perpendicular frame", () => {
  // About +y the frame is u = (1, 0, 0), v = (0, 0, -1); local y is the parent.
  assertAxis(childAxis(recipe(0, 0), up, { x: 1, y: 0, z: 0 }, 1), { x: 1, y: 0, z: 0 });
  assertAxis(childAxis(recipe(0, 0), up, { x: 0, y: 0, z: 1 }, 1), { x: 0, y: 0, z: -1 });
  assertAxis(childAxis(recipe(0, 0), up, { x: 0, y: 2, z: 0 }, 1), up);
});

test("bends fully down or up at unit gravitropism of either sign", () => {
  assertAxis(childAxis(recipe(1, 0), up, { x: 1, y: 0, z: 0 }, 1), { x: 0, y: -1, z: 0 });
  assertAxis(childAxis(recipe(-1, 0), up, { x: 1, y: 0, z: 0 }, 1), up);
});

test("blends half way toward down at gravitropism one half", () => {
  // (1, 0, 0) / 2 + (0, -1, 0) / 2, normalized.
  assertAxis(childAxis(recipe(0.5, 0), up, { x: 1, y: 0, z: 0 }, 1), {
    x: Math.SQRT1_2,
    y: -Math.SQRT1_2,
    z: 0,
  });
});

test("falls back to the parent for a zero local direction", () => {
  assertAxis(childAxis(recipe(0, 0), up, { x: 0, y: 0, z: 0 }, 1), up);
});

test("jitters the bent axis by seeded samples of its key, then normalizes", () => {
  const spread: number = 0.25;
  const raw: IAutoMovieVector3 = {
    x: 1 + spread * (2 * seededValue(9, 4, 0x64697200, 0) - 1),
    y: spread * (2 * seededValue(9, 4, 0x64697200, 1) - 1),
    z: spread * (2 * seededValue(9, 4, 0x64697200, 2) - 1),
  };
  const length: number = Math.hypot(raw.x, raw.y, raw.z);
  assertAxis(childAxis(recipe(0, spread), up, { x: 1, y: 0, z: 0 }, 4), {
    x: raw.x / length,
    y: raw.y / length,
    z: raw.z / length,
  });
});
