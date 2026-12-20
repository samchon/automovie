import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import assert from "node:assert/strict";

import type {
  IAutoMovieImplicitRegion,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMesh,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../test/skin-rig/prepareHumanSkinTube";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";

test("baked elbow flexion matches the crease and preserves the neutral arm", (): void => {
  const length: number = 0.05;
  const radius: number = 0.006;
  const limit: number = 110;
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "arm",
    bones: [
      { bone: "leftUpperArm", parent: null, rest, constraint: null },
      {
        bone: "leftLowerArm",
        parent: "leftUpperArm",
        rest: { ...rest, translation: { x: 0, y: length, z: 0 } },
        axes: {
          flexion: { x: 1, y: 0, z: 0 },
          abduction: { x: 0, y: 1, z: 0 },
          twist: { x: 0, y: 0, z: 1 },
        },
        constraint: {
          flexion: { min: 0, max: limit },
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
  const vertexRegions: number[] = [];
  const sides: number = 12;
  const rings: number = 8;
  for (const r of [0, 1])
    for (let j: number = 0; j < rings; ++j)
      for (let k: number = 0; k < sides; ++k) {
        const angle: number = (2 * Math.PI * k) / sides;
        const y: number =
          ((1 - r) * length * j) / rings + r * length * (1 + (j + 1) / rings);
        positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
        normals.push(Math.cos(angle), 0, Math.sin(angle));
        boneIndices.push(r, 0, 0, 0);
        weights.push(1, 0, 0, 0);
        vertexRegions.push(r);
        if (j + 1 === rings) continue;
        const a: number = (r * rings + j) * sides + k;
        const b: number = (r * rings + j) * sides + ((k + 1) % sides);
        indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    indices,
    uvs: null,
    skin: {
      joints: ["leftUpperArm", "leftLowerArm"],
      boneIndices,
      weights,
      method: "dual-quaternion",
    },
  };
  const resolve: ReturnType<
    typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose
  > = AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton);
  const restBones: IAutoMovieResolvedBone[] = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  const { targets, contact } = prepareHumanImplicitContact({
    mesh,
    skeleton,
    restBones,
    jointAxes: {},
    restFrames: {},
    coordinates: new Float64Array(positions.length),
    owners: ["arm"],
    lining: new Set(),
  });
  assert.equal(contact, null);
  assert.ok(targets.length > 0);
  // The tubes each cover less than 24 sampling cells.
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const field: IAutoMovieImplicitRegion | null =
        AutoMovieGeometryImplicitSkinning.fitRegion(
          positions,
          normals,
          Array.from(
            { length: rings * sides },
            (_: unknown, i: number): number => r * rings * sides + i,
          ),
          [0, r * length, 0, 0, (r + 1) * length, 0],
          [r === 1, r === 0],
          24,
        );
      assert.ok(field);
      return field;
    },
  );
  const project: AutoMovieGeometryImplicitSkinning.IProjectContact =
    AutoMovieGeometryImplicitSkinning.prepareContact({
      regions,
      carriers: [0, 1],
      restBones,
      restPositions: positions,
      indices: mesh.indices,
      restNormals: mesh.normals,
      vertexRegions,
      pairs: [[1, 0]],
      clearance: AutoMovieCoreFilmTolerance.REFINEMENT / 2,
    });
  const read: ReturnType<
    typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights
  > = AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
  const raw: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, restBones);
  const baked: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(
      { ...mesh, targets },
      restBones,
    );
  for (let i: number = 0; i <= 40; ++i) {
    const flexion: number = (limit * i) / 40;
    const pose: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion, abduction: null, twist: null }],
    };
    const posed: IAutoMovieResolvedBone[] = resolve(pose);
    const expected: Float64Array = raw(
      posed,
      new Float64Array(positions.length),
    );
    const actual: Float64Array = baked(
      posed,
      new Float64Array(positions.length),
      read(pose),
    );
    const { vertices, shifts } = project(posed, expected);
    vertices.forEach((v: number, k: number): void => {
      for (let a: number = 0; a < 3; ++a)
        expected[3 * v + a] = expected[3 * v + a]! + shifts[3 * k + a]!;
    });
    if (i === 0)
      // Identity rotations and translations leave only double rounding at the
      // scale of this 10 cm arm. Allow eight unit-scale rounding errors.
      actual.forEach((value: number, axis: number): void => {
        assert.ok(Math.abs(value - positions[axis]!) <= 8 * Number.EPSILON);
      });
    for (let v: number = 0; v < actual.length; v += 3) {
      const error: number = Math.hypot(
        actual[v]! - expected[v]!,
        actual[v + 1]! - expected[v + 1]!,
        actual[v + 2]! - expected[v + 2]!,
      );
      assert.ok(
        error <= AutoMovieCoreFilmTolerance.REFINEMENT / 4,
        `vertex ${v / 3} at ${flexion} degrees: ${error} m`,
      );
    }
  }
});

test("baked elbow targets preserve triangle orientation after skinning", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
  const { bodyMesh, skeleton, jointAxes, restFrames, restBones } = prepared;
  const { contact, indices } = bodyMesh;
  assert.ok(contact && indices);
  const follow: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveHelperFollow> =
    AutoMovieCoreKinematics.prepareResolveHelperFollow(skeleton, jointAxes, restFrames);
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, jointAxes, restFrames);
  const before: Float64Array = new Float64Array(bodyMesh.positions.length);
  const after: Float64Array = new Float64Array(before.length);
  for (const bone of ["leftLowerArm", "rightLowerArm"] as const) {
    const targets: IAutoMovieMeshMorphTarget[] = (bodyMesh.targets ?? []).filter(
      (target: IAutoMovieMeshMorphTarget): boolean => target.name.startsWith(`contact.${bone}.`),
    );
    assert.ok(targets.length > 0);
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...bodyMesh, targets }, restBones, skeleton.helpers,
      );
    const weights: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
    for (const target of targets) {
      const peak = target.driver?.curve.points.find((point): boolean => point.output === 1);
      assert.ok(peak);
      const pose: IAutoMoviePose = follow({
        skeleton: skeleton.id,
        root: null,
        joints: [{ bone, flexion: peak.source, abduction: null, twist: null }],
      });
      const posed: readonly IAutoMovieResolvedBone[] = resolve(pose);
      skin(posed, before, undefined, pose.helpers);
      skin(posed, after, weights(pose), pose.helpers);
      assert.ok(target.indices);
      const moved: Set<number> = new Set(target.indices);
      let checked: number = 0;
      for (let t: number = 0; t < indices.length; t += 3) {
        const a: number = indices[t]!;
        const b: number = indices[t + 1]!;
        const c: number = indices[t + 2]!;
        if (!moved.has(a) && !moved.has(b) && !moved.has(c)) continue;
        const labels: ArrayLike<number> = contact.vertexRegions;
        if (labels[a] !== labels[b] || labels[a] !== labels[c]) continue;
        const normal = (p: Float64Array): IAutoMovieVector3 => {
          const edge = (v: number): IAutoMovieVector3 => ({
            x: p[3 * v]! - p[3 * a]!,
            y: p[3 * v + 1]! - p[3 * a + 1]!,
            z: p[3 * v + 2]! - p[3 * a + 2]!,
          });
          return AutoMovieGeometryVector3.cross(edge(b), edge(c));
        };
        const n: IAutoMovieVector3 = normal(before);
        if (AutoMovieGeometryVector3.dot(n, n) === 0) continue;
        assert.ok(AutoMovieGeometryVector3.dot(n, normal(after)) > 0,
          `${target.name} at ${peak.source} degrees reversed face ${t / 3}`);
        ++checked;
      }
      assert.ok(checked > 0, target.name);
    }
  }
});

test("baked contact excludes sub-threshold rest offsets from sparse supports", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
  const contacts: IAutoMovieMeshMorphTarget[] = (
    prepared.bodyMesh.targets ?? []
  ).filter((target: IAutoMovieMeshMorphTarget): boolean =>
    target.name.startsWith("contact."),
  );
  assert.ok(contacts.length > 0);
  for (const target of contacts) {
    assert.ok(target.indices !== null && target.indices !== undefined);
    const p: readonly number[] | Float32Array = target.positions;
    for (let k: number = 0; k < p.length; k += 3) {
      const shift: number = Math.hypot(p[k]!, p[k + 1]!, p[k + 2]!);
      assert.ok(
        shift > 1e-5,
        `${target.name} at ${target.indices[k / 3]} stores ${shift} m`,
      );
    }
  }
});

test("head contact field does not let a recurved jaw child cull the face and forehead", (): void => {
  const rest = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const axes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  // Neck at y=0, head at y=0.06, jaw recurved downward at (0, 0.03, 0.02) so
  // (jaw - head) · (head - neck) = -0.0018 < 0 (not a distal continuation).
  const skeleton: IAutoMovieSkeleton = {
    id: "neck-head-jaw",
    bones: [
      { bone: "upperChest", parent: null, rest, axes, constraint: null },
      {
        bone: "neck",
        parent: "upperChest",
        rest: { ...rest, translation: { x: 0, y: 0.08, z: 0 } },
        axes,
        constraint: { flexion: { min: 0, max: 45 }, abduction: null, twist: null },
      },
      {
        bone: "head",
        parent: "neck",
        rest: { ...rest, translation: { x: 0, y: 0.06, z: 0 } },
        axes,
        constraint: { flexion: { min: 0, max: 45 }, abduction: null, twist: null },
      },
      {
        bone: "jaw",
        parent: "head",
        rest: { ...rest, translation: { x: 0, y: -0.03, z: 0.02 } },
        axes,
        constraint: null,
      },
    ],
  };
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  // Build a sphere centred at head (0, 0.14, 0) with radius 0.08 m, plus a
  // small chest ring at y=0 so head-upperChest contact is declared.
  const stacks: number = 8;
  const slices: number = 12;
  const headR: number = 0.08;
  const headCy: number = 0.14;
  for (let i: number = 0; i <= stacks; ++i) {
    const phi: number = (Math.PI * i) / stacks;
    for (let j: number = 0; j < slices; ++j) {
      const theta: number = (2 * Math.PI * j) / slices;
      const nx: number = Math.sin(phi) * Math.cos(theta);
      const ny: number = Math.cos(phi);
      const nz: number = Math.sin(phi) * Math.sin(theta);
      positions.push(headR * nx, headCy + headR * ny, headR * nz);
      normals.push(nx, ny, nz);
      // Lower ring belongs to neck; rest belongs to head.
      const boneIdx: number = i === stacks ? 1 : 2;
      boneIndices.push(boneIdx, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  }
  for (let i: number = 0; i < stacks; ++i)
    for (let j: number = 0; j < slices; ++j) {
      const a: number = i * slices + j;
      const b: number = i * slices + ((j + 1) % slices);
      indices.push(a, a + slices, b, b, a + slices, b + slices);
    }
  const chestStart: number = positions.length / 3;
  for (let k: number = 0; k < 2; ++k)
    for (let j: number = 0; j < slices; ++j) {
      const theta: number = (2 * Math.PI * j) / slices;
      positions.push(0.1 * Math.cos(theta), -0.05 + 0.05 * k, 0.1 * Math.sin(theta));
      normals.push(Math.cos(theta), 0, Math.sin(theta));
      boneIndices.push(0, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  for (let j: number = 0; j < slices; ++j) {
    const a: number = chestStart + j;
    const b: number = chestStart + ((j + 1) % slices);
    indices.push(a, a + slices, b, b, a + slices, b + slices);
  }
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    indices,
    uvs: null,
    skin: {
      joints: ["upperChest", "neck", "head", "jaw"],
      boneIndices,
      weights,
      method: "linear",
    },
  };
  const resolve = AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton);
  const restBones: IAutoMovieResolvedBone[] = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  const { contact } = prepareHumanImplicitContact({
    mesh,
    skeleton,
    restBones,
    jointAxes: {},
    restFrames: {},
    coordinates: new Float64Array(positions.length),
    owners: ["body"],
    lining: new Set(),
  });
  assert.ok(contact !== null);
  const headIdx: number = contact.carriers.indexOf("head");
  assert.ok(headIdx >= 0);
  const headRegion: IAutoMovieImplicitRegion = contact.regions[headIdx]!;
  // If jaw were erroneously treated as a distal cut child, the head segment
  // would point downward and cull the crown/forehead (y > headCy). Verify the
  // fitted head region keeps centres on the upper face and crown (y > 0.18 m).
  let maxCentreY: number = -Infinity;
  for (let k: number = 1; k < headRegion.centres.length; k += 3)
    if (headRegion.centres[k]! > maxCentreY) maxCentreY = headRegion.centres[k]!;
  assert.ok(
    maxCentreY > headCy + 0.05,
    `expected head centres to reach crown/forehead (> ${headCy + 0.05}), got max y = ${maxCentreY}`,
  );
});

test("multi-DOF hip and head-neck contacts resolve per pose instead of baking 1D flexion morphs", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
  const targetNames: string[] = (prepared.bodyMesh.targets ?? []).map(
    (t: IAutoMovieMeshMorphTarget): string => t.name,
  );
  // 1-DOF hinges (elbow, knee) bake into 1D flexion morphs; 3-DOF ball-and-socket
  // hip and multi-joint head-neck pairs must never bake 1D flexion-only morphs
  // that would stamp neutral-abduction indentations into abducted/twisted poses.
  assert.ok(
    targetNames.some((n: string): boolean => n.startsWith("contact.leftLowerLeg.") || n.startsWith("contact.leftLowerArm.")),
    "expected at least one 1-DOF hinge contact bake",
  );
  for (const multiDof of ["contact.leftUpperLeg.", "contact.rightUpperLeg.", "contact.head."]) {
    assert.equal(
      targetNames.some((n: string): boolean => n.startsWith(multiDof)),
      false,
      `multi-DOF contact ${multiDof}* must resolve per pose, not bake as 1D flexion`,
    );
  }
  const contact = prepared.bodyMesh.contact;
  assert.ok(contact !== null && contact !== undefined);
  const pairNames: Set<string> = new Set(
    contact.pairs.map(([a, b]): string =>
      [contact.carriers[a]!, contact.carriers[b]!].sort().join(":"),
    ),
  );
  for (const expected of [
    "hips:leftUpperLeg",
    "leftUpperLeg:spine",
    "hips:rightUpperLeg",
    "rightUpperLeg:spine",
    "head:neck",
    "jaw:neck",
  ]) {
    assert.ok(
      pairNames.has(expected),
      `expected ${expected} in per-pose resolved contact.pairs`,
    );
  }
});
