import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanWorkDivision } from "./IHumanWorkDivision";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";

const LENGTH: number = 0.05;
const RADIUS: number = 0.006;
const LIMIT: number = 110;
const SIDES: number = 12;
const RINGS: number = 8;
const GAP: number = 0.03;

interface IBilateralFixture {
  mesh: IAutoMovieMesh;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  /** First vertex of the right half. Vertex v of the left lies across from v + halfCount. */
  halfCount: number;
}

/**
 * Two identical tube arms offset along z, the right one the exact z-mirror of
 * the left, vertex order preserved: vertex v of the left half is vertex
 * v + halfCount of the right half at reflected rest position.
 */
function bilateralArm(): IBilateralFixture {
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  // Flexion about the lateral axis z: reflection conjugates R(a, θ) into
  // R(M·a, −θ) = R(a, θ) exactly when a is ±z, so both sides flex by the same
  // angle about the same axis vector in a mirrored rig.
  const hinge = {
    flexion: { x: 0, y: 0, z: 1 },
    abduction: { x: 1, y: 0, z: 0 },
    twist: { x: 0, y: 1, z: 0 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "arms",
    bones: [
      { bone: "chest", parent: null, rest, constraint: null },
      {
        bone: "leftUpperArm",
        parent: "chest",
        rest: { ...rest, translation: { x: 0, y: 0, z: GAP } },
        constraint: null,
      },
      {
        bone: "leftLowerArm",
        parent: "leftUpperArm",
        rest: { ...rest, translation: { x: 0, y: LENGTH, z: 0 } },
        axes: hinge,
        constraint: {
          flexion: { min: 0, max: LIMIT },
          abduction: null,
          twist: null,
        },
      },
      {
        bone: "rightUpperArm",
        parent: "chest",
        rest: { ...rest, translation: { x: 0, y: 0, z: -GAP } },
        constraint: null,
      },
      {
        bone: "rightLowerArm",
        parent: "rightUpperArm",
        rest: { ...rest, translation: { x: 0, y: LENGTH, z: 0 } },
        axes: hinge,
        constraint: {
          flexion: { min: 0, max: LIMIT },
          abduction: null,
          twist: null,
        },
      },
    ],
  };
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (const side of [0, 1]) {
    const sign: number = side === 0 ? 1 : -1;
    for (const r of [0, 1])
      for (let j: number = 0; j < RINGS; ++j)
        for (let k: number = 0; k < SIDES; ++k) {
          const angle: number = (2 * Math.PI * k) / SIDES;
          const y: number =
            ((1 - r) * LENGTH * j) / RINGS + r * LENGTH * (1 + (j + 1) / RINGS);
          positions.push(
            RADIUS * Math.cos(angle),
            y,
            sign * (GAP + RADIUS * Math.sin(angle)),
          );
          // The mirrored tube's outward normal mirrors in z as well.
          normals.push(Math.cos(angle), 0, sign * Math.sin(angle));
          const boneIndex: number = 2 * side + r;
          boneIndices.push(boneIndex, 0, 0, 0);
          weights.push(1, 0, 0, 0);
          if (j + 1 === RINGS) continue;
          const a: number = (side * 2 * RINGS + r * RINGS + j) * SIDES + k;
          const b: number = (side * 2 * RINGS + r * RINGS + j) * SIDES + ((k + 1) % SIDES);
          // A reflection turns a triangle's winding around.
          if (side === 0) indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
          else indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
  }
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    indices,
    uvs: null,
    skin: {
      joints: ["leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"],
      boneIndices,
      weights,
      method: "dual-quaternion",
    },
  };
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton);
  const restBones: IAutoMovieResolvedBone[] = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  return {
    mesh,
    skeleton,
    restBones,
    halfCount: positions.length / 6,
  };
}

/** Bitwise equality of two baked target lists. */
function assertSameTargets(
  expected: readonly IAutoMovieMeshMorphTarget[],
  actual: readonly IAutoMovieMeshMorphTarget[],
): void {
  assert.equal(actual.length, expected.length);
  for (let k: number = 0; k < expected.length; ++k) {
    assert.equal(actual[k]!.name, expected[k]!.name);
    assert.deepEqual(Array.from(actual[k]!.indices ?? []), Array.from(expected[k]!.indices ?? []));
    const ep: number[] | Float32Array = expected[k]!.positions;
    const ap: number[] | Float32Array = actual[k]!.positions;
    assert.equal(ap.length, ep.length);
    for (let i: number = 0; i < ep.length; ++i) assert.equal(ap[i], ep[i]);
    assert.deepEqual(actual[k]!.driver, expected[k]!.driver);
  }
}

/** Prepare the contact with work that another thread could do, and count the samples of each step. */
function runContact(
  world: IBilateralFixture,
  reverse: boolean,
): { targets: IAutoMovieMeshMorphTarget[]; steps: number[] } {
  const steps: number[] = [];
  const divide: IHumanWorkDivision = (kind, shared) => {
    const run = (HUMAN_CONTACT_WORK as unknown as Record<string, (shared: unknown) => (item: unknown) => unknown>)[
      kind
    ]!(structuredClone(shared));
    return (items: readonly unknown[]): unknown[] => {
      if (kind === "contactSample" && items.length > 0) steps.push(items.length);
      const order: number[] = [...items.keys()];
      if (reverse) order.reverse();
      const out: unknown[] = [];
      for (const i of order) out[i] = structuredClone(run(structuredClone(items[i])));
      return out;
    };
  };
  const { targets } = prepareHumanImplicitContact({
    mesh: world.mesh,
    skeleton: world.skeleton,
    restBones: world.restBones,
    jointAxes: {},
    restFrames: {},
    coordinates: new Float64Array(world.mesh.positions.length),
    owners: ["arm"],
    lining: new Set(),
    divide,
  });
  return { targets, steps };
}

test("reversed batch execution reproduces the synchronous bake bitwise", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const forward = runContact(world, false);
  // Five first angles of each elbow, asked for in one step.
  assert.equal(forward.steps[0], 2 * 5);
  const reversed = runContact(world, true);
  assertSameTargets(forward.targets, reversed.targets);
});

test("work that nobody divides gives the same bake bitwise", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const { targets } = prepareHumanImplicitContact({
    mesh: world.mesh,
    skeleton: world.skeleton,
    restBones: world.restBones,
    jointAxes: {},
    restFrames: {},
    coordinates: new Float64Array(world.mesh.positions.length),
    owners: ["arm"],
    lining: new Set(),
  });
  assertSameTargets(targets, runContact(world, false).targets);
});

test("both sides of a symmetric arm come out alike by the same calculation", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const { targets } = runContact(world, false);
  const of = (side: string): IAutoMovieMeshMorphTarget[] => targets.filter(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name.startsWith(`contact.${side}LowerArm.`),
  );
  const left: IAutoMovieMeshMorphTarget[] = of("left");
  const right: IAutoMovieMeshMorphTarget[] = of("right");
  assert.ok(left.length > 0);
  assert.equal(right.length, left.length);
  // A shift below the least that a target stores may fall away on one side.
  const least: number = 1.1e-5;
  for (let k: number = 0; k < left.length; ++k) {
    const read = (target: IAutoMovieMeshMorphTarget, from: number, sign: number): Map<number, number[]> =>
      new Map(Array.from(target.indices!, (v: number, i: number): [number, number[]] => [
        v - from, [target.positions[3 * i]!, target.positions[3 * i + 1]!, sign * target.positions[3 * i + 2]!],
      ]));
    const one: Map<number, number[]> = read(left[k]!, 0, 1);
    const other: Map<number, number[]> = read(right[k]!, world.halfCount, -1);
    for (const v of new Set([...one.keys(), ...other.keys()])) {
      const a: number[] = one.get(v) ?? [0, 0, 0];
      const b: number[] = other.get(v) ?? [0, 0, 0];
      assert.ok(
        Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) <=
          (one.has(v) && other.has(v) ? 1e-6 : least),
        `vertex ${v} of ${left[k]!.name}`,
      );
    }
  }
});
