import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test, vi } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanContactMiss } from "./IHumanContactMiss";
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
  rig: IAutoMovieSkinRig;
  /** First vertex of the right half. Vertex v of the left lies across from v + halfCount. */
  halfCount: number;
}

/**
 * Two identical tube arms offset along z, the right one the exact z-mirror of
 * the left, vertex order preserved: vertex v of the left half is vertex
 * v + halfCount of the right half at reflected rest position.
 */
function bilateralArm(): IBilateralFixture {
  // Flexion about the lateral axis z: reflection conjugates R(a, θ) into
  // R(M·a, −θ) = R(a, θ) exactly when a is ±z, so both sides flex by the same
  // angle about the same axis vector in a mirrored rig.
  const elbow: IAutoMovieVector3 = { x: 0, y: LENGTH, z: 0 };
  const rig: IAutoMovieSkinRig = createHumanHingeRig("chest", { x: 0, y: 0, z: 1 }, [
    { link: "leftUpperArm", parent: "chest", at: { x: 0, y: 0, z: GAP } },
    { link: "leftLowerArm", parent: "leftUpperArm", at: elbow, most: LIMIT },
    { link: "rightUpperArm", parent: "chest", at: { x: 0, y: 0, z: -GAP } },
    { link: "rightLowerArm", parent: "rightUpperArm", at: elbow, most: LIMIT },
  ]);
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
            RADIUS * AutoMovieGeometryMath.cos(angle),
            y,
            sign * (GAP + RADIUS * AutoMovieGeometryMath.sin(angle)),
          );
          // The mirrored tube's outward normal mirrors in z as well.
          normals.push(AutoMovieGeometryMath.cos(angle), 0, sign * AutoMovieGeometryMath.sin(angle));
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
  return {
    mesh,
    rig,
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
    assert.ok(expected[k]!.weight);
    assert.deepEqual(actual[k]!.weight, expected[k]!.weight);
  }
}

/** Prepare the contact with work that another thread could do, and count the samples of each step. */
function runContact(
  world: IBilateralFixture,
  reverse: boolean,
  partners?: Int32Array,
): { contact: IAutoMovieMeshContact | null; targets: IAutoMovieMeshMorphTarget[]; steps: number[]; fieldCalls: number } {
  const steps: number[] = [];
  let fieldCalls: number = 0;
  const divide: IHumanWorkDivision = (kind, shared) => {
    const run = (HUMAN_CONTACT_WORK as unknown as Record<string, (shared: unknown) => (item: unknown) => unknown>)[
      kind
    ]!(structuredClone(shared));
    return (items: readonly unknown[]): unknown[] => {
      if (kind === "contactSample" && items.length > 0) steps.push(items.length);
      if (kind === "contactField") fieldCalls += items.length;
      const order: number[] = [...items.keys()];
      if (reverse) order.reverse();
      const out: unknown[] = [];
      for (const i of order) out[i] = structuredClone(run(structuredClone(items[i])));
      return out;
    };
  };
  const { contact, targets } = prepareHumanImplicitContact({
    mesh: world.mesh,
    rig: world.rig,
    coordinates: new Float64Array(world.mesh.positions.length),
    owners: ["arm"],
    lining: new Set(),
    accuracy: HUMAN_SKIN_ACCURACY,
    ...(partners === undefined ? {} : { partners }),
    divide,
  });
  return { contact, targets, steps, fieldCalls };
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
    rig: world.rig,
    coordinates: new Float64Array(world.mesh.positions.length),
    owners: ["arm"],
    lining: new Set(),
    accuracy: HUMAN_SKIN_ACCURACY,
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
  const least: number = 1.1 * leastHumanShift(HUMAN_SKIN_ACCURACY);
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
        AutoMovieGeometryMath.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) <=
          (one.has(v) && other.has(v) ? 1e-6 : least),
        `vertex ${v} of ${left[k]!.name}`,
      );
    }
  }
});

test("unresolved hinge intervals survive reflection with a stationary and a moving knot", () => {
  const { mesh, rig, halfCount } = bilateralArm();
  const partners = pairHumanSides(mesh.positions, mesh.indices!);
  const gap = 0.00125;
  // Supply independent knot errors at the Geometry boundary. Only the
  // middle knot moves a vertex and can therefore make a morph target.
  const bake = vi.spyOn(AutoMovieGeometryImplicitSkinning, "bakeInBetweensBatch").mockImplementation((specs) => {
    assert.equal(specs.length, 1);
    return specs.map(({ from, to }) => [
      { angle: from, vertices: new Int32Array(), shifts: new Float64Array(), missed: gap },
      { angle: (from + to) / 2, vertices: Int32Array.of(0), shifts: Float64Array.of(0, 0, gap), missed: Infinity },
      { angle: to, vertices: new Int32Array(), shifts: new Float64Array() },
    ]);
  });
  try {
    const { targets, missed } = prepareHumanImplicitContact({
      mesh, rig, partners, coordinates: new Float64Array(mesh.positions.length),
      owners: ["arm"], lining: new Set(), accuracy: HUMAN_SKIN_ACCURACY,
    });
    assert.equal(bake.mock.calls.length, 1);
    assert.equal(targets.length, 2);
    assert.deepEqual(targets.map((t) => t.indices![0]).sort((a, b) => a - b), [0, halfCount]);
    assert.equal(missed?.length, 4);
    for (const bone of ["leftLowerArm", "rightLowerArm"]) {
      const spans: readonly IHumanContactMiss[] = missed!.filter((row) => row.bone === bone);
      assert.deepEqual(spans.map(({ from, to, distance }) => [from, to, distance]), [
        [0, LIMIT / 2, gap], [LIMIT / 2, LIMIT, Infinity],
      ]);
      assert.ok(spans.every(({ tolerance }) => tolerance === 5 * HUMAN_SKIN_ACCURACY / 2));
    }
  } finally {
    bake.mockRestore();
  }
});

test("symmetric partners halve contact sample and field work while preserving asymmetric bakes", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const partners: Int32Array = pairHumanSides(world.mesh.positions, world.mesh.indices!);
  const unreflected = runContact(world, false);
  const reflected = runContact(world, false, partners);
  // Symmetric right-side hinges and fields reflect from the left side without extra work.
  assert.equal(unreflected.steps[0], 10);
  assert.equal(reflected.steps[0], 5);
  assert.ok(reflected.fieldCalls > 0 && reflected.fieldCalls * 2 === unreflected.fieldCalls,
    JSON.stringify({ reflected: reflected.fieldCalls, unreflected: unreflected.fieldCalls }));
  assert.equal(reflected.targets.length, unreflected.targets.length);
  const least: number = 1.1 * leastHumanShift(HUMAN_SKIN_ACCURACY);
  for (let k: number = 0; k < unreflected.targets.length; ++k) {
    const a: IAutoMovieMeshMorphTarget = unreflected.targets[k]!;
    const b: IAutoMovieMeshMorphTarget = reflected.targets[k]!;
    assert.equal(b.name, a.name);
    assert.deepEqual(b.weight, a.weight);
    const mapOf = (target: IAutoMovieMeshMorphTarget): Map<number, number[]> =>
      new Map(Array.from(target.indices!, (v: number, i: number): [number, number[]] => [
        v, [target.positions[3 * i]!, target.positions[3 * i + 1]!, target.positions[3 * i + 2]!],
      ]));
    const ma = mapOf(a);
    const mb = mapOf(b);
    for (const v of new Set([...ma.keys(), ...mb.keys()])) {
      const pa: number[] = ma.get(v) ?? [0, 0, 0];
      const pb: number[] = mb.get(v) ?? [0, 0, 0];
      assert.ok(
        AutoMovieGeometryMath.hypot(pa[0]! - pb[0]!, pa[1]! - pb[1]!, pa[2]! - pb[2]!) <=
          (ma.has(v) && mb.has(v) ? 1e-6 : least),
        `vertex ${v} of ${a.name}`,
      );
    }
  }

  // Asymmetric range on the right elbow must disable reflection for that hinge and bake both sides.
  const asymmetricRig: IAutoMovieSkinRig = createHumanHingeRig("chest", { x: 0, y: 0, z: 1 }, [
    { link: "leftUpperArm", parent: "chest", at: { x: 0, y: 0, z: GAP } },
    { link: "leftLowerArm", parent: "leftUpperArm", at: { x: 0, y: LENGTH, z: 0 }, most: LIMIT },
    { link: "rightUpperArm", parent: "chest", at: { x: 0, y: 0, z: -GAP } },
    { link: "rightLowerArm", parent: "rightUpperArm", at: { x: 0, y: LENGTH, z: 0 }, most: LIMIT - 15 },
  ]);
  const asymmetric = runContact({ ...world, rig: asymmetricRig }, false, partners);
  assert.equal(asymmetric.steps[0], 10);
});

test("a reflected forearm refits its own surface after a unilateral breadth edit", () => {
  const world = bilateralArm();
  const { mesh } = world;
  const paired = runContact(world, false, pairHumanSides(mesh.positions, mesh.indices!)).contact;
  assert.ok(paired);
  const right = paired.carriers.indexOf("rightLowerArm");
  const left = paired.carriers.indexOf("leftLowerArm");
  const fit = paired.regions[right]!.fit;
  const other = paired.regions[left]!.fit;
  assert.ok(fit?.segment && other?.segment);
  assert.notEqual(fit.joined, other.joined);
  assert.deepEqual(fit.joined, [true, false]);
  assert.deepEqual(fit.segment, [0, LENGTH, -GAP, 0, 2 * LENGTH, -GAP]);
  assert.deepEqual(other.segment, [0, LENGTH, GAP, 0, 2 * LENGTH, GAP]);

  // Widen the cross sections on the right, keeping the bone and both ends fixed.
  const vertices: number[] = [];
  const positions = Array.from(mesh.positions);
  for (const [v, region] of paired.vertexRegions.entries()) {
    if (region !== right) continue;
    vertices.push(v);
    positions[3 * v] = 2 * positions[3 * v]!;
  }
  const edited = runContact({ ...world, mesh: { ...mesh, positions } }, false).contact;
  assert.ok(edited);
  const normals = AutoMovieGeometryMeshInspectionOperations.computeAngleWeightedVertexNormals({
    vertices: Float64Array.from(positions), triangles: Uint32Array.from(mesh.indices!),
  }).normals;
  const fresh = edited.regions[edited.carriers.indexOf("rightLowerArm")]!;
  const refitted = AutoMovieGeometryImplicitSkinning.fitRegion(
    positions, normals, vertices, fit.segment, fit.joined, fit.samples, fit.cut,
  );
  assert.notDeepEqual(fresh.centres, paired.regions[right]!.centres);
  assert.deepEqual(refitted, fresh);
  assert.deepEqual(edited.regions[edited.carriers.indexOf("leftLowerArm")], paired.regions[left]);
});

test("rotated right-handed limb rest frames and unrelated unmatched vertices still reflect symmetric hinges", (): void => {
  const world: IBilateralFixture = bilateralArm();
  // Rotate right-arm rest frames 180 deg about Y (mirroring X and Z local axes while
  // keeping right-handed frames) and negate rightLowerArm's local flexion axis so its
  // world-space flexion turn remains the exact sagittal mirror of leftLowerArm.
  const rotatedRig: IAutoMovieSkinRig = {
    ...world.rig,
    rig: {
      ...world.rig.rig,
      joints: (world.rig.rig.joints ?? []).map((joint) => {
        if (joint.id === "rightUpperArm")
          return { ...joint, frame: { ...joint.frame, rotation: { x: 0, y: 1, z: 0, w: 0 } } };
        if (joint.id === "rightLowerArm" && joint.motion.type === "axes")
          return {
            ...joint,
            motion: {
              ...joint.motion,
              axes: joint.motion.axes.map((axis) =>
                axis.id === "flexion" ? { ...axis, direction: { x: 0, y: 0, z: -1 } } : axis,
              ),
            },
          };
        return joint;
      }),
    },
  };
  // Append an unrelated unmatched median-adjacent vertex on chest so global isFullMirror is false.
  const meshWithUnmatched: IAutoMovieMesh = {
    ...world.mesh,
    positions: [...world.mesh.positions, 0.01, 0.02, 0.003],
    normals: [...(world.mesh.normals ?? []), 1, 0, 0],
    skin: {
      ...world.mesh.skin!,
      joints: [...world.mesh.skin!.joints, "chest"],
      boneIndices: [...world.mesh.skin!.boneIndices, 4, 0, 0, 0],
      weights: [...world.mesh.skin!.weights, 1, 0, 0, 0],
    },
  };
  const partners: Int32Array = pairHumanSides(meshWithUnmatched.positions, meshWithUnmatched.indices!);
  assert.equal(partners[partners.length - 1], -1);
  const unreflected = runContact({ ...world, mesh: meshWithUnmatched, rig: rotatedRig }, false);
  const reflected = runContact({ ...world, mesh: meshWithUnmatched, rig: rotatedRig }, false, partners);
  assert.equal(unreflected.steps[0], 10);
  assert.equal(reflected.steps[0], 5);
  assert.equal(reflected.fieldCalls, unreflected.fieldCalls - 2);
  assert.equal(reflected.targets.length, unreflected.targets.length);
  const least: number = 1.1 * leastHumanShift(HUMAN_SKIN_ACCURACY);
  for (let k: number = 0; k < unreflected.targets.length; ++k) {
    const a: IAutoMovieMeshMorphTarget = unreflected.targets[k]!;
    const b: IAutoMovieMeshMorphTarget = reflected.targets[k]!;
    assert.equal(b.name, a.name);
    assert.deepEqual(b.weight, a.weight);
    const mapOf = (target: IAutoMovieMeshMorphTarget): Map<number, number[]> =>
      new Map(Array.from(target.indices!, (v: number, i: number): [number, number[]] => [
        v, [target.positions[3 * i]!, target.positions[3 * i + 1]!, target.positions[3 * i + 2]!],
      ]));
    const ma = mapOf(a);
    const mb = mapOf(b);
    for (const v of new Set([...ma.keys(), ...mb.keys()])) {
      const pa: number[] = ma.get(v) ?? [0, 0, 0];
      const pb: number[] = mb.get(v) ?? [0, 0, 0];
      assert.ok(
        AutoMovieGeometryMath.hypot(pa[0]! - pb[0]!, pa[1]! - pb[1]!, pa[2]! - pb[2]!) <=
          (ma.has(v) && mb.has(v) ? 1e-6 : least),
        `vertex ${v} of ${a.name}`,
      );
    }
  }

  // Flipping rightLowerArm's flexion direction breaks relative-turn symmetry and must bake both sides.
  const wrongSignRig: IAutoMovieSkinRig = {
    ...rotatedRig,
    rig: {
      ...rotatedRig.rig,
      joints: (rotatedRig.rig.joints ?? []).map((joint) =>
        joint.id === "rightLowerArm" && joint.motion.type === "axes"
          ? {
              ...joint,
              motion: {
                ...joint.motion,
                axes: joint.motion.axes.map((axis) =>
                  axis.id === "flexion" ? { ...axis, direction: { x: 0, y: 0, z: 1 } } : axis,
                ),
              },
            }
          : joint,
      ),
    },
  };
  const wrongSign = runContact({ ...world, mesh: meshWithUnmatched, rig: wrongSignRig }, false, partners);
  assert.equal(wrongSign.steps[0], 10);
});

test("unrelated asymmetric corrective folds do not block symmetric hinge reflection, while active asymmetric folds do", (): void => {
  const world: IBilateralFixture = bilateralArm();
  const partners: Int32Array = pairHumanSides(world.mesh.positions, world.mesh.indices!);
  const unrelatedFoldMesh: IAutoMovieMesh = {
    ...world.mesh,
    skin: {
      ...world.mesh.skin!,
      correctives: {
        moved: [0, 1, 2],
        folds: [{
          center: { x: 0.01, y: 0.01, z: 0.005 },
          radius: { x: 0.02, y: 0.02, z: 0.02 },
          plateau: 0.5,
          share: 0.5,
          passes: 2,
          from: 0.3,
          to: 0.9,
          swings: [{
            bone: "leftUpperArm",
            parent: "chest",
            axis: { x: 0, y: 1, z: 0 },
            toward: { x: 1, y: 0, z: 0 },
          }],
        }],
      },
    },
  };
  const unrelatedReflected = runContact({ ...world, mesh: unrelatedFoldMesh }, false, partners);
  assert.equal(unrelatedReflected.steps[0], 5);

  // An asymmetric fold driven by leftLowerArm itself MUST disable reflection.
  const activeFoldMesh: IAutoMovieMesh = {
    ...world.mesh,
    skin: {
      ...world.mesh.skin!,
      correctives: {
        moved: [0, 1, 2],
        folds: [{
          center: { x: 0, y: LENGTH, z: GAP },
          radius: { x: 0.02, y: 0.02, z: 0.02 },
          plateau: 0.5,
          share: 0.5,
          passes: 2,
          from: 0.3,
          to: 0.9,
          swings: [{
            bone: "leftLowerArm",
            parent: "leftUpperArm",
            axis: { x: 0, y: 1, z: 0 },
            toward: { x: 1, y: 0, z: 0 },
          }],
        }],
      },
    },
  };
  const activeReflected = runContact({ ...world, mesh: activeFoldMesh }, false, partners);
  assert.equal(activeReflected.steps[0], 10);
});
