import assert from "node:assert/strict";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieCoreKinematics } from "@automovie/core";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";
import { prepareHumanContactMirror } from "./prepareHumanContactMirror";
import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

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
  /** First vertex index of the right half; vertex v mirrors to v + halfCount. */
  halfCount: number;
  numbers: ReadonlyMap<AutoMovieHumanoidBone, number>;
  vertexRegions: readonly number[];
}

/**
 * Two identical tube arms offset along z, the right one the exact z-mirror of
 * the left, vertex order preserved: vertex v of the left half is vertex
 * v + halfCount of the right half at reflected rest position.
 */
function bilateralArm(options?: {
  rightFlexionMax?: number;
  asymmetricWeights?: boolean;
}): IBilateralFixture {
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
          flexion: { min: 0, max: options?.rightFlexionMax ?? LIMIT },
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
          // Optionally unbalance the right side's weights: geometry still
          // mirrors, but flexion moves the sides differently.
          if (side === 1 && r === 1 && options?.asymmetricWeights === true) {
            boneIndices.push(boneIndex, boneIndex - 1, 0, 0);
            weights.push(0.95, 0.05, 0, 0);
          } else {
            boneIndices.push(boneIndex, 0, 0, 0);
            weights.push(1, 0, 0, 0);
          }
          if (j + 1 === RINGS) continue;
          const a: number = (side * 2 * RINGS + r * RINGS + j) * SIDES + k;
          const b: number = (side * 2 * RINGS + r * RINGS + j) * SIDES + ((k + 1) % SIDES);
          indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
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
  const resolve: ReturnType<typeof AutoMovieCoreKinematics.prepareResolvePose> =
    AutoMovieCoreKinematics.prepareResolvePose(skeleton);
  const restBones: IAutoMovieResolvedBone[] = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  // Region numbering follows the driver: first use order of the baked and
  // resolved pairs — lower and upper arms per side.
  const measured: ReturnType<typeof readHumanSelfContactRegions> =
    readHumanSelfContactRegions({
      skin: mesh.skin!,
      helpers: [],
      owners: ["arm"],
      coordinates: new Float64Array(positions.length),
      lining: new Set(),
      parts: [],
    });
  const order: AutoMovieHumanoidBone[] = [
    "leftLowerArm",
    "leftUpperArm",
    "rightLowerArm",
    "rightUpperArm",
  ];
  const numbers: Map<AutoMovieHumanoidBone, number> = new Map(
    order.map(
      (
        bone: AutoMovieHumanoidBone,
        at: number,
      ): [AutoMovieHumanoidBone, number] => [bone, at],
    ),
  );
  const regionIndices: number[] = measured.regions.map(
    (name: string): number => numbers.get(name as AutoMovieHumanoidBone) ?? -1,
  );
  const vertexRegions: number[] = Array.from(
    measured.vertexRegions,
    (region: number): number => regionIndices[region]!,
  );
  return {
    mesh,
    skeleton,
    restBones,
    halfCount: positions.length / 6,
    numbers,
    vertexRegions,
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

/** Count how many independent bake jobs one preparation enqueues. */
function runContact(
  world: IBilateralFixture,
  reverse: boolean,
): { targets: IAutoMovieMeshMorphTarget[]; jobCounts: number[] } {
  const jobCounts: number[] = [];
  const batchMap = <T, U>(
    items: readonly T[],
    run: (item: T, index: number) => U,
  ): U[] => {
    jobCounts.push(items.length);
    const out: (U | undefined)[] = new Array<U | undefined>(items.length).fill(
      undefined,
    );
    if (reverse) for (let i: number = items.length - 1; i >= 0; --i) out[i] = run(items[i]!, i);
    else for (let i: number = 0; i < items.length; ++i) out[i] = run(items[i]!, i);
    return out as U[];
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
    batchMap,
  });
  return { targets, jobCounts };
}

/**
 * @evidence contracts/development/common.md#meaningful-documentation A bilateral pair of tube arms folds both elbows through the same bake.
 * @evidence contracts/development/testing.md#behavioral-verification The welded rest positions mirror exactly, so the right elbow copies the left bake; the counting batch map observes that only one independent bake ran.
 * @evidence contracts/development/testing.md#independent-expectations The copy is checked against the vertex layout directly: right indices are the left indices shifted by half the vertex count, x and y shifts identical, z negated bitwise.
 */
test("verified bilateral joints copy the mirrored bake bit-exactly", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const { targets, jobCounts } = runContact(world, false);
  // The first batch is the joint batch: one independent bake (the left
  // elbow) — the right elbow copied it. Every later batch is one interval's
  // pair of quarter samples.
  assert.equal(jobCounts[0], 1);
  assert.ok(jobCounts.slice(1).every((n: number): boolean => n === 2));
  const left: IAutoMovieMeshMorphTarget[] = targets.filter(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name.startsWith("contact.leftLowerArm."),
  );
  const right: IAutoMovieMeshMorphTarget[] = targets.filter(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name.startsWith("contact.rightLowerArm."),
  );
  assert.ok(left.length > 0);
  assert.equal(right.length, left.length);
  for (let k: number = 0; k < left.length; ++k) {
    const li: number[] | Uint32Array = left[k]!.indices ?? [];
    const ri: number[] | Uint32Array = right[k]!.indices ?? [];
    assert.equal(ri.length, li.length);
    for (let i: number = 0; i < li.length; ++i)
      assert.equal(ri[i], li[i]! + world.halfCount);
    const lp: number[] | Float32Array = left[k]!.positions;
    const rp: number[] | Float32Array = right[k]!.positions;
    assert.equal(rp.length, lp.length);
    for (let i: number = 0; i < lp.length; i += 3) {
      assert.equal(rp[i], lp[i]);
      assert.equal(rp[i + 1], lp[i + 1]);
      assert.equal(rp[i + 2], -lp[i + 2]!);
    }
    // Same kept-sample index: zero-displacement knots emit no target, so the
    // suffix counts kept samples, not emitted ones.
    assert.equal(right[k]!.name, left[k]!.name.replace("left", "right"));
    assert.equal(right[k]!.driver?.bone, "rightLowerArm");
    assert.deepEqual(right[k]!.driver?.curve, left[k]!.driver?.curve);
  }
  // The vertex mirror table the verification built is the exact layout shift.
  const mirrors = prepareHumanContactMirror({
    positions: world.mesh.positions,
    vertexRegions: world.vertexRegions,
    numbers: world.numbers,
    skeleton: world.skeleton,
    restBones: world.restBones,
    jointAxes: {},
    restFrames: {},
    hasField: (): boolean => true,
    baked: [
      {
        bone: "leftLowerArm",
        pairs: [["leftLowerArm", "leftUpperArm"]],
      },
      {
        bone: "rightLowerArm",
        pairs: [["rightLowerArm", "rightUpperArm"]],
      },
    ],
  });
  assert.equal(mirrors[0], null);
  assert.ok(mirrors[1] !== null && mirrors[1] !== undefined);
  assert.equal(mirrors[1]!.source, 0);
  for (let v: number = 0; v < world.halfCount; ++v)
    if (world.vertexRegions[v]! >= 0)
      assert.equal(mirrors[1]!.vertexMirror[v]!, v + world.halfCount);
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification A parallel batch map may execute out of order; index placement keeps the reduction identical.
 * @evidence contracts/development/testing.md#independent-expectations The synchronous preparation is the reference; reversing execution must reproduce every target bitwise.
 */
test("reversed batch execution reproduces the synchronous bake bitwise", (): void => {
  // Unequal flexion limits force two independent joint bakes, so the
  // reversal exercises a genuinely parallel reduction.
  const world: IBilateralFixture = bilateralArm({ rightFlexionMax: LIMIT - 5 });
  const forward = runContact(world, false);
  assert.equal(forward.jobCounts[0], 2);
  const reversed = runContact(world, true);
  assertSameTargets(forward.targets, reversed.targets);
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification Unequal flexion limits break the mirror contract even on mirrored geometry.
 * @evidence contracts/development/testing.md#independent-expectations Both sides then bake independently: the counting batch map observes two jobs and both sides still gain their targets.
 */
test("unequal flexion limits fall back to independent bakes", (): void => {
  const world: IBilateralFixture = bilateralArm({ rightFlexionMax: LIMIT - 5 });
  const { targets, jobCounts } = runContact(world, false);
  assert.equal(jobCounts[0], 2);
  assert.ok(
    targets.some((t: IAutoMovieMeshMorphTarget): boolean =>
      t.name.startsWith("contact.leftLowerArm."),
    ),
  );
  assert.ok(
    targets.some((t: IAutoMovieMeshMorphTarget): boolean =>
      t.name.startsWith("contact.rightLowerArm."),
    ),
  );
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification Mirrored geometry with unbalanced skin weights passes the weld but flexes asymmetrically.
 * @evidence contracts/development/testing.md#independent-expectations The probe of the copy against the right side's own pipeline rejects it bitwise, so both elbows bake independently.
 */
test("asymmetric skin weights fail the probe and bake both sides", (): void => {
  const world: IBilateralFixture = bilateralArm({ asymmetricWeights: true });
  const { targets, jobCounts } = runContact(world, false);
  // Geometry mirrors, so the structural checks pass and only one bake is
  // enqueued; rejection can only come from the probe afterwards.
  assert.equal(jobCounts[0], 1);
  const left: IAutoMovieMeshMorphTarget[] = targets.filter(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name.startsWith("contact.leftLowerArm."),
  );
  const right: IAutoMovieMeshMorphTarget[] = targets.filter(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name.startsWith("contact.rightLowerArm."),
  );
  assert.ok(left.length > 0);
  assert.ok(right.length > 0);
  // The right bake is genuine, not a copy: it departs somewhere from the
  // exact mirror of the left bake.
  let copyHolds: boolean = right.length === left.length;
  for (let k: number = 0; k < left.length && copyHolds; ++k) {
    const li: number[] | Uint32Array = left[k]!.indices ?? [];
    const ri: number[] | Uint32Array = right[k]!.indices ?? [];
    copyHolds = ri.length === li.length;
    for (let i: number = 0; i < li.length && copyHolds; ++i)
      copyHolds = ri[i] === li[i]! + world.halfCount;
    const lp: number[] | Float32Array = left[k]!.positions;
    const rp: number[] | Float32Array = right[k]!.positions;
    copyHolds = copyHolds && rp.length === lp.length;
    for (let i: number = 0; i < lp.length && copyHolds; i += 3)
      copyHolds =
        rp[i] === lp[i] && rp[i + 1] === lp[i + 1] && rp[i + 2] === -lp[i + 2]!;
  }
  assert.equal(copyHolds, false);
});
