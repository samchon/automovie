import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieImplicitRegion,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMesh,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test, vi } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { humanContactClearance } from "./humanContactClearance";
import { createHumanContactBakeEvaluator } from "./createHumanContactBakeEvaluator";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";

test.each([1, 2, 16, 32])("Prepare contact regions once and skip unused rest poses for %i requests", (count): void => {
  const upper = "leftUpperArm";
  const lower = "leftLowerArm";
  const rig = createHumanHingeRig(upper, { x: 1, y: 0, z: 0 }, [
    { link: lower, parent: upper, at: { x: 0, y: 0.05, z: 0 }, most: 110 },
  ]);
  let reads = 0;
  const vertexRegions = new Proxy([0, 1], {
    get(rows, key) {
      if (key === "0" || key === "1") ++reads;
      return Reflect.get(rows, key);
    },
  });
  const sample = createHumanContactBakeEvaluator({
    rig, vertexRegions, carriers: [upper, lower], clearance: humanContactClearance(HUMAN_SKIN_ACCURACY),
    positions: [0, 0.025, 0, 0, 0.075, 0], normals: null, indices: null,
    skin: { joints: [upper, lower], method: "dual-quaternion", boneIndices: [0, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0] },
    jobs: [
      { bone: lower, pair: [1, 0], rest: 0, range: [0, 110] },
      { bone: lower, pair: [1, 0], rest: 0, range: [0, 90] },
    ],
  });
  for (let i = 0; i < count; ++i)
    assert.deepEqual(sample(0, 0), { vertices: new Int32Array(), shifts: new Float64Array() });
  assert.equal(reads, 0);
  const bent = sample(0, 55);
  assert.equal(reads, 2);
  assert.deepEqual(sample(1, 55), bent);
  sample(0, 0);
  assert.deepEqual(sample(0, 55), bent);
  assert.equal(reads, 2);
});

test("contact bake skips fold offsets when no fold bends past onset and evaluates active folds once per sample", (): void => {
  const upper = "leftUpperArm";
  const lower = "leftLowerArm";
  const rig = createHumanHingeRig(upper, { x: 1, y: 0, z: 0 }, [
    { link: lower, parent: upper, at: { x: 0, y: 0.05, z: 0 }, most: 110 },
  ]);
  let movedReads: number = 0;
  const rawMoved = [0, 1];
  const moved = new Proxy(rawMoved, {
    get(target, key) {
      if (key === "0" || key === "1") ++movedReads;
      return Reflect.get(target, key);
    },
  });
  const prepare = AutoMovieGeometrySkinning.prepareSkinMeshInto;
  let blends: number = 0;
  let restReads: number = 0;
  const spy = vi.spyOn(AutoMovieGeometrySkinning, "prepareSkinMeshInto").mockImplementation((mesh, rest) => {
    const blend = prepare(mesh, rest);
    return (...args) => {
      // The unbent support of each limb is read once at setup. Every
      // live pose needs one combined blend with both inverse Jacobians.
      if (args[0] === rest) ++restReads;
      else {
        ++blends;
        assert.equal(args[3]?.length, rawMoved.length);
        assert.equal(args[5]?.length, 9 * rawMoved.length);
      }
      return blend(...args);
    };
  });
  const create = () => createHumanContactBakeEvaluator({
    rig,
    vertexRegions: [0, 1],
    carriers: [upper, lower],
    clearance: humanContactClearance(HUMAN_SKIN_ACCURACY),
    positions: [0, 0.025, 0, 0, 0.075, 0],
    normals: [0, 0, 1, 0, 0, 1],
    indices: [0, 1, 0],
    skin: {
      joints: [upper, lower],
      method: "dual-quaternion",
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0],
      correctives: {
        moved,
        folds: [{
          center: { x: 0, y: 0.05, z: 0 },
          radius: { x: 0.05, y: 0.05, z: 0.05 },
          plateau: 0.25,
          share: 0.5,
          passes: 2,
          from: 0.8,
          to: 1.5,
          swings: [{
            bone: lower,
            parent: upper,
            axis: { x: 0, y: 1, z: 0 },
            toward: { x: 0, y: 0, z: 1 },
          }],
        }],
      },
    },
    jobs: [{ bone: lower, pair: [1, 0], rest: 0, range: [0, 110] }],
  });
  try {
    const sample = create();
    // Below onset (20 degrees < 0.8 radians) there is no fold graph to build.
    const shallow = sample(0, 20);
    assert.equal(movedReads, 0);
    const active = sample(0, 80);
    const afterFirstActive: number = movedReads;
    assert.ok(afterFirstActive > 0);
    // Restore a straight pose between bends. The graph already holds the
    // support indices, so even an active pose needs no further traversal.
    assert.deepEqual(sample(0, 20), shallow);
    assert.equal(movedReads, afterFirstActive);
    sample(0, 90);
    assert.deepEqual(sample(0, 80), active);
    assert.equal(movedReads, afterFirstActive);
    assert.equal(spy.mock.calls.length, 1);
    assert.ok(restReads <= 2);
    assert.equal(blends, 5);
  } finally {
    spy.mockRestore();
  }
});

test("baked elbow flexion keeps both limbs on their own side and preserves the neutral arm",(): void => {
  const length: number = 0.05;
  const radius: number = 0.006;
  const limit: number = 110;
  const rig: IAutoMovieSkinRig = createHumanHingeRig("leftUpperArm", { x: 1, y: 0, z: 0 }, [
    { link: "leftLowerArm", parent: "leftUpperArm", at: { x: 0, y: length, z: 0 }, most: limit },
  ]);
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
        positions.push(radius * AutoMovieGeometryMath.cos(angle), y, radius * AutoMovieGeometryMath.sin(angle));
        normals.push(AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle));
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
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const { targets, contact } = prepareHumanImplicitContact({
    mesh,
    rig,
    coordinates: new Float64Array(positions.length),
    owners: ["arm"],
    lining: new Set(),
    accuracy: HUMAN_SKIN_ACCURACY,
  });
  assert.equal(contact, null);
  assert.ok(targets.length > 0);
  const read: ReturnType<typeof AutoMovieGeometryRigPoseOperations.prepareShapeWeights> =
    AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser);
  const baked: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(
      { ...mesh, targets },
      rest,
    );
  for (let i: number = 0; i <= 40; ++i) {
    const flexion: number = (limit * i) / 40;
    const { posed, bones } = place([
      { coordinate: { of: "leftLowerArm", axis: "flexion" }, value: flexion },
    ]);
    const actual: Float64Array = baked(
      bones,
      new Float64Array(positions.length),
      read(posed),
    );
    if (i === 0)
      // Identity rotations and translations leave only double rounding at the
      // scale of this 10 cm arm. Allow eight unit-scale rounding errors.
      actual.forEach((value: number, axis: number): void => {
        assert.ok(Math.abs(value - positions[axis]!) <= 8 * Number.EPSILON);
      });
    // The limbs meet in the plane that halves the angle of the elbow. Each keeps half the clearance from it.
    const half: number = (flexion / 360) * Math.PI;
    for (let v: number = 0; v < actual.length; v += 3) {
      const way: number = (actual[v + 1]! - length) * AutoMovieGeometryMath.cos(half) + actual[v + 2]! * AutoMovieGeometryMath.sin(half);
      assert.ok(
        (vertexRegions[v / 3] === 1 ? way : -way) >= humanContactClearance(HUMAN_SKIN_ACCURACY) / 2,
        `vertex ${v / 3} at ${flexion} degrees: ${way} m`,
      );
    }
  }
});

test("baked elbow targets preserve triangle orientation after skinning", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(true).skin;
  const { bodyMesh } = prepared;
  const { contact, indices } = bodyMesh;
  assert.ok(contact && indices);
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(prepared.model.rig!);
  const before: Float64Array = new Float64Array(bodyMesh.positions.length);
  const after: Float64Array = new Float64Array(before.length);
  for (const bone of ["leftLowerArm", "rightLowerArm"] as const) {
    const targets: IAutoMovieMeshMorphTarget[] = (bodyMesh.targets ?? []).filter(
      (target: IAutoMovieMeshMorphTarget): boolean => target.name.startsWith(`contact.${bone}.`),
    );
    assert.ok(targets.length > 0);
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...bodyMesh, targets }, rest);
    const weights: ReturnType<typeof AutoMovieGeometryRigPoseOperations.prepareShapeWeights> =
      AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser);
    for (const target of targets) {
      const peak = target.weight?.factors[0]?.curve.points.find((point): boolean => point.output === 1);
      assert.ok(peak);
      const { posed, bones } = place([
        { coordinate: { of: bone, axis: "flexion" }, value: peak.source },
      ]);
      skin(bones, before);
      skin(bones, after, weights(posed));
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
  const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(true).skin;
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
      const shift: number = AutoMovieGeometryMath.hypot(p[k]!, p[k + 1]!, p[k + 2]!);
      assert.ok(
        shift > leastHumanShift(HUMAN_SKIN_ACCURACY),
        `${target.name} at ${target.indices[k / 3]} stores ${shift} m`,
      );
    }
  }
});

test("head contact field does not let a recurved jaw child cull the face and forehead", (): void => {
  // Neck at y=0, head at y=0.06, jaw recurved downward at (0, 0.03, 0.02) so
  // (jaw - head) · (head - neck) = -0.0018 < 0 (not a distal continuation).
  const rig: IAutoMovieSkinRig = createHumanHingeRig("upperChest", { x: 1, y: 0, z: 0 }, [
    { link: "neck", parent: "upperChest", at: { x: 0, y: 0.08, z: 0 }, most: 45 },
    { link: "head", parent: "neck", at: { x: 0, y: 0.06, z: 0 }, most: 45 },
    { link: "jaw", parent: "head", at: { x: 0, y: -0.03, z: 0.02 } },
  ]);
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
      const nx: number = AutoMovieGeometryMath.sin(phi) * AutoMovieGeometryMath.cos(theta);
      const ny: number = AutoMovieGeometryMath.cos(phi);
      const nz: number = AutoMovieGeometryMath.sin(phi) * AutoMovieGeometryMath.sin(theta);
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
      indices.push(a, b, a + slices, b, b + slices, a + slices);
    }
  const chestStart: number = positions.length / 3;
  for (let k: number = 0; k < 2; ++k)
    for (let j: number = 0; j < slices; ++j) {
      const theta: number = (2 * Math.PI * j) / slices;
      positions.push(0.1 * AutoMovieGeometryMath.cos(theta), -0.05 + 0.05 * k, 0.1 * AutoMovieGeometryMath.sin(theta));
      normals.push(AutoMovieGeometryMath.cos(theta), 0, AutoMovieGeometryMath.sin(theta));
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
  const { contact } = prepareHumanImplicitContact({
    mesh,
    rig,
    coordinates: new Float64Array(positions.length),
    owners: ["body"],
    lining: new Set(),
    accuracy: HUMAN_SKIN_ACCURACY,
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
  const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(true).skin;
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
