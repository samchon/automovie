import assert from "node:assert/strict";
import { AutoMovieCoreSkinning } from "@automovie/core";
import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import { boundHumanBodyDrivers } from "./boundHumanBodyDrivers";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const COLUMNS: number = 31;
const PITCH: number = 0.01;

/**
 * Two flat strips along x, each bound to the hips and to one helper whose
 * weight falls linearly from one at x = 0 to zero at x = `reach`. A helper
 * slide of `d` along +x carries x to x + w(x) d, which folds the strip once
 * `d` exceeds `reach`: the first fold of a slide `d` is at step `reach / d`.
 */
function createStrips(reaches: readonly [number, number]): {
  mesh: IAutoMovieMesh;
  restBones: IAutoMovieResolvedBone[];
  helpers: IAutoMovieHelperBone[];
} {
  const names: readonly AutoMovieSkinHelperBone[] = [
    "leftUpperLegInner",
    "rightUpperLegInner",
  ];
  const joints: AutoMovieSkinJoint[] = ["hips", ...names];
  const positions: number[] = [];
  const indices: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  reaches.forEach((reach: number, side: number): void => {
    const first: number = positions.length / 3;
    for (let row: number = 0; row < 2; ++row)
      for (let column: number = 0; column < COLUMNS; ++column) {
        const x: number = column * PITCH;
        positions.push(x, row * PITCH, side);
        const share: number = Math.max(0, 1 - x / reach);
        boneIndices.push(0, side + 1, 0, 0);
        weights.push(1 - share, share, 0, 0);
      }
    for (let column: number = 0; column + 1 < COLUMNS; ++column) {
      const a: number = first + column;
      const b: number = a + 1;
      const c: number = b + COLUMNS;
      const d: number = a + COLUMNS;
      indices.push(a, b, c, a, c, d);
    }
  });
  return {
    mesh: {
      positions,
      normals: null,
      uvs: null,
      indices,
      skin: { joints, rollHelpers: [], boneIndices, weights, method: "linear" },
    },
    restBones: [{
      bone: "hips",
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: 0, z: 0 },
      worldRotation: IDENTITY,
    }],
    helpers: names.map((bone: AutoMovieSkinHelperBone): IAutoMovieHelperBone => ({
      bone,
      parent: "hips",
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: {
        flexion: { min: -180, max: 180 },
        abduction: { min: -180, max: 180 },
        twist: { min: -180, max: 180 },
      },
    })),
  };
}

function slide(bone: AutoMovieSkinHelperBone, x: number): IAutoMovieHelperPose {
  return {
    bone,
    flexion: 0,
    abduction: 0,
    twist: 0,
    translation: { x, y: 0, z: 0 },
  };
}

function driver(
  side: "left" | "right",
  slides: readonly number[],
): IAutoMovieHelperDriver {
  return {
    name: `${side}UpperLeg`,
    source: `${side}UpperLeg`,
    distance: "swing",
    kernel: "exponential",
    radius: 40,
    normalize: true,
    threshold: 0.001,
    poses: [
      { name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [] },
      ...slides.map((x: number, k: number) => ({
        name: `example${k}`,
        flexion: 30 * (k + 1),
        abduction: 0,
        twist: 0,
        helpers: [slide(`${side}UpperLegInner`, x)],
      })),
    ],
  };
}

/** The smallest ratio of a triangle's posed area along its rest normal. */
function leastAreaRatio(
  strips: ReturnType<typeof createStrips>,
  articulation: readonly IAutoMovieHelperPose[],
): number {
  const place = AutoMovieCoreSkinning.prepareSkinMeshInto(
    strips.mesh,
    strips.restBones,
    strips.helpers,
  );
  const count: number = strips.mesh.positions.length / 3;
  const rest: Float64Array = place(strips.restBones, new Float64Array(3 * count));
  const posed: Float64Array = place(
    strips.restBones,
    new Float64Array(3 * count),
    undefined,
    articulation,
  );
  const indices: ArrayLike<number> = strips.mesh.indices!;
  const normal = (p: Float64Array, t: number): [number, number, number] => {
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    const ux: number = p[b]! - p[a]!;
    const uy: number = p[b + 1]! - p[a + 1]!;
    const uz: number = p[b + 2]! - p[a + 2]!;
    const vx: number = p[c]! - p[a]!;
    const vy: number = p[c + 1]! - p[a + 1]!;
    const vz: number = p[c + 2]! - p[a + 2]!;
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  let least: number = Infinity;
  for (let t: number = 0; t < indices.length / 3; ++t) {
    const n: [number, number, number] = normal(rest, t);
    const m: [number, number, number] = normal(posed, t);
    least = Math.min(
      least,
      (n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) /
        (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]),
    );
  }
  return least;
}

test("a driver example that folds the rest skin keeps four fifths of its first fold's step", (): void => {
  const strips: ReturnType<typeof createStrips> = createStrips([0.1, 0.125]);
  const drivers: IAutoMovieHelperDriver[] = [
    driver("left", [0.25, 0.05]),
    driver("right", [0.25, 0.05]),
  ];
  // Unbounded, the slide of 0.25 folds both strips: its steps to the first
  // fold are 0.1 / 0.25 and 0.125 / 0.25.
  for (const [k, side] of [[0, "left"], [1, "right"]] as const)
    assert.ok(
      leastAreaRatio(strips, drivers[k]!.poses[1]!.helpers) < 0,
      `the ${side} example must fold the rest strip unbounded`,
    );
  const bounded: IAutoMovieHelperDriver[] = boundHumanBodyDrivers({
    mesh: strips.mesh,
    restBones: strips.restBones,
    helpers: strips.helpers,
    drivers,
  });
  assert.equal(bounded.length, drivers.length);
  for (const [k, side] of [[0, "left"], [1, "right"]] as const) {
    const example: IAutoMovieHelperPose = bounded[k]!.poses[1]!.helpers[0]!;
    // The mirrored pair keeps the smaller share, 0.8 * 0.1 / 0.25.
    assert.ok(
      Math.abs(example.translation!.x - 0.8 * 0.1) <= 1e-9,
      `the ${side} slide keeps ${example.translation!.x}`,
    );
    assert.deepEqual(
      [example.flexion, example.abduction, example.twist, example.translation!.y, example.translation!.z],
      [0, 0, 0, 0, 0],
    );
    // An example clear of folds and the rest example keep their articulation.
    assert.equal(bounded[k]!.poses[2], drivers[k]!.poses[2]);
    assert.equal(bounded[k]!.poses[0], drivers[k]!.poses[0]);
    // Every bounded example leaves each rest triangle at least a fifth of its
    // area on its own side.
    for (const pose of bounded[k]!.poses)
      assert.ok(leastAreaRatio(strips, pose.helpers) >= 0.2 - 1e-9);
  }
});

test("a bounded example scales its turns, slides and scale departures by one share and folds nothing", (): void => {
  const strips: ReturnType<typeof createStrips> = createStrips([0.1, 0.1]);
  const folding: IAutoMovieHelperPose = {
    ...slide("leftUpperLegInner", 0.25),
    flexion: 1,
    abduction: -2,
    twist: 3,
    scale: { x: 1.1, y: 0.9, z: 1 },
  };
  const left: IAutoMovieHelperDriver = {
    ...driver("left", []),
    poses: [
      driver("left", []).poses[0]!,
      { name: "fold", flexion: 60, abduction: 0, twist: 0, helpers: [folding] },
    ],
  };
  assert.ok(leastAreaRatio(strips, [folding]) < 0);
  // A driver without a mirrored partner keeps its own share.
  const [bounded]: IAutoMovieHelperDriver[] = boundHumanBodyDrivers({
    mesh: strips.mesh,
    restBones: strips.restBones,
    helpers: strips.helpers,
    drivers: [left],
  });
  const example: IAutoMovieHelperPose = bounded!.poses[1]!.helpers[0]!;
  const share: number = example.translation!.x / 0.25;
  assert.ok(share > 0 && share < 1);
  assert.ok(Math.abs(example.flexion! - share) <= 1e-12);
  assert.ok(Math.abs(example.abduction! + 2 * share) <= 1e-12);
  assert.ok(Math.abs(example.twist! - 3 * share) <= 1e-12);
  assert.ok(Math.abs(example.scale!.x - (1 + 0.1 * share)) <= 1e-12);
  assert.ok(Math.abs(example.scale!.y - (1 - 0.1 * share)) <= 1e-12);
  assert.equal(example.scale!.z, 1);
  // A turn bends the straight path, so the margin promises no fold, not a
  // fifth of the area.
  assert.ok(leastAreaRatio(strips, bounded!.poses[1]!.helpers) > 0);
});
