import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieGarmentWearer, IAutoMovieHumanBodyMeasures, IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, it, onTestFinished } from "vitest";

import { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { flankHumanRibs } from "../test/skin-rig/flankHumanRibs";
import { prepareHumanMasterSkin } from "../test/skin-rig/prepareHumanMasterSkin";
import { readHumanSkinMeasures } from "../test/skin-rig/readHumanSkinMeasures";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { poseGarmentWearer } from "./poseGarmentWearer";

describe("the finished survey skin", (): void => {
  useHumanTestSharedStore();
  let skin: IAutoMovieHumanPreparedSkin;
  beforeAll((): void => {
    skin = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman);
  }, 900_000);

  /** The middle of the waist, as the wearer's own measures find it. */
  function waistOf(bound: Wearer.IBinding): Wearer.IMeasurement["waist"] {
    const taken = bound.measure();
    if (!taken.success) assert.fail(JSON.stringify(taken.errors));
    return taken.value.waist;
  }

  it("opens the fitting stance with one released skin instance and preserves the rest rows", () => {
    const instances: IAutoMovieHumanSkinInstance[] = [];
    const binding = Wearer.prepare(skin);
    const counted: IAutoMovieHumanPreparedSkin = {
      ...skin,
      instantiate() {
        const instance = skin.instantiate();
        instances.push(instance);
        return instance;
      },
    };
    const neutral = poseGarmentWearer(counted, [], binding);
    assert.ok(neutral.success);
    assert.equal(instances.length, 0);
    const posed = poseGarmentWearer(counted, [
      { coordinate: { of: "leftUpperLeg", axis: "abduction" }, value: 10 },
      { coordinate: { of: "rightUpperLeg", axis: "abduction" }, value: 10 },
    ], binding);
    if (!posed.success) assert.fail(JSON.stringify(posed.errors));
    assert.equal(instances.length, 1);
    assert.ok(instances[0]!.disposed);
    assert.ok(posed.value.joints.leftLowerLeg!.z < neutral.value.joints.leftLowerLeg!.z);
    assert.ok(posed.value.joints.rightLowerLeg!.z > neutral.value.joints.rightLowerLeg!.z);
    assert.deepEqual(posed.value.indices, neutral.value.indices);
    assert.ok(Array.from(posed.value.positions).some((x, i) => x !== neutral.value.positions[i]));
    // A stance past a limit is worn at the limit, and that is told.
    const past = poseGarmentWearer(counted, [
      { coordinate: { of: "leftUpperLeg", axis: "abduction" }, value: 60 },
    ], binding);
    if (!past.success) assert.fail(JSON.stringify(past.errors));
    assert.ok(past.warnings?.some(({ severity, reason }) => severity === "warning" && reason.includes("leftUpperLeg")));
    assert.ok(past.value.joints.leftLowerLeg!.z < posed.value.joints.leftLowerLeg!.z);
    assert.equal(instances.length, 2);
    assert.ok(instances[1]!.disposed);
  });

  it.each([
    ["at rest", []],
    // Bent elbows turn no skin of the trunk.
    ["with bent elbows", ["leftLowerArm", "rightLowerArm"].map((of) => ({ coordinate: { of, axis: "flexion" as const }, value: 60 }))],
  ] as const)("the finished skin has the chest, the waist and the hip of its survey %s", (_, values) => {
    const { params } = HUMAN_TEST_PEOPLE.averageWoman;
    const stated: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    onTestFinished((): void => instance.dispose());
    const update = instance.applyPose({ root: null, values });
    assert.ok(update.success && !update.warnings?.length, JSON.stringify(update));
    const joints = humanCanonicalJointsOf(params);
    const read = readHumanSkinMeasures({
      positions: instance.positions(), indices: skin.bodyMesh.indices!, stated,
      joints, surface: skin, flanks: flankHumanRibs(joints, stated),
    });
    const wrong: string[] = ([
      "chestCircumference", "chestBreadth", "chestDepth", "waistCircumference", "waistBreadth", "waistDepth",
      "hipCircumference", "hipBreadth", "buttockDepth",
    ] as const).flatMap((key) => {
      const [value, asked] = [Number(read[key]), stated[key]];
      return Math.abs(value - asked) <= Math.max(2, 0.005 * asked) ? [] : [`${key}: ${asked.toFixed(1)} asked, ${value.toFixed(1)} read`];
    });
    assert.deepEqual(wrong, []);
  });

  it("keeps a prior posed snapshot and rejects stale pose and skin generations", () => {
    const bound = Wearer.prepare(skin);
    assert.ok(bound.success);
    const section = bound.value.section(waistOf(bound.value));
    assert.ok(section.success);
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    const first = bound.value.pose(instance,0);
    assert.ok(first.success);
    const x: number = first.value.positions[0]!;
    const restRoot = skin.model.rig!.root;
    instance.patch({
      root: {
        position: { x: restRoot.position.x + 1, y: restRoot.position.y, z: restRoot.position.z },
        rotation: restRoot.rotation,
      },
    });
    assert.ok(!bound.value.pose(instance,0).success);
    const next = bound.value.pose(instance,instance.poseRevision);
    assert.ok(next.success);
    assert.ok(nclose(next.value.positions[0]!,x+1,1e-9));
    assert.ok(nclose(first.value.positions[0]!,x,1e-12));
    const other = bindHumanTube(false).skin.instantiate();
    assert.ok(!bound.value.pose(other,0).success);
    other.dispose();
    instance.dispose();
    assert.ok(!bound.value.pose(instance,instance.poseRevision).success);
  });

  it("carries the transverse cut with the prepared skin even when the hips stack vertically", () => {
    const bound = Wearer.prepare(skin);
    assert.ok(bound.success);
    const instance = skin.instantiate();
    try {
      // A centre shifted forward shortens the arc on the +X (front) side.
      const waist = waistOf(bound.value);
      const center = { ...waist, x: waist.x + 0.02 };
      const [middle, level] = [bound.value.section(waist), bound.value.section(center)];
      assert.ok(middle.success && level.success);
      assert.ok(level.value.frontLeft < middle.value.frontLeft && level.value.backLeft > middle.value.backLeft);
      const restRoot = skin.model.rig!.root;
      const tilt = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
      instance.patch({ root: {
        position: Q.rotateVector(tilt, restRoot.position),
        rotation: Q.multiply(tilt, restRoot.rotation),
      } });
      const pose = bound.value.pose(instance, instance.poseRevision);
      assert.ok(pose.success);
      const tilted = Wearer.section(pose.value, { x: center.x, y: -center.z, z: center.y });
      if (!tilted.success) assert.fail(JSON.stringify(tilted.errors));
      for (const side of ["frontLeft", "frontRight", "backLeft", "backRight"] as const)
        assert.ok(nclose(tilted.value[side], level.value[side], 1e-9));
    } finally {
      instance.dispose();
    }
  });
});

it("measures the trunk and the legs, and no arm or foot", () => {
  const { skin } = bindHumanTube(false);
  const names = ["trunk", "leg.left", "leg.right", "arm.right", "leg.left.foot", "tail"];
  const coordinates = skin.coordinates.slice();
  for (let i: number = 0; i < names.length; ++i) coordinates[i*3] = i;
  const bound = Wearer.prepare({ ...skin, coordinates, owners: names });
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  assert.deepEqual(names.map((_, i) => bound.value.neutral.accepts!(i)),
    [true, true, true, false, false, false]);
});

it("splits an asymmetric rectangular torso at anatomical planes", () => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0,1]) positions.push(-0.1,y,-0.08, 0.2,y,-0.08, 0.2,y,0.12, -0.1,y,0.12);
  for (let i: number = 0; i < 4; ++i) {
    const j: number = (i+1)%4;
    indices.push(i,i+4,j,j,i+4,j+4);
  }
  const wearer: IAutoMovieGarmentWearer = {positions,indices,joints:{}};
  for (const y of [0,0.33,0.5]) {
    const result = Wearer.section(wearer,{x:0,y,z:0});
    assert.ok(result.success);
    assert.ok(nclose(result.value.frontLeft,0.32,1e-12));
    assert.ok(nclose(result.value.frontRight,0.22,1e-12));
    assert.ok(nclose(result.value.backLeft,0.28,1e-12));
    assert.ok(nclose(result.value.backRight,0.18,1e-12));
  }
  assert.ok(!Wearer.section({...wearer,indices:indices.slice(3)},{x:0,y:0.5,z:0}).success);
  assert.ok(!Wearer.section(wearer,{x:0.3,y:0.5,z:0}).success);
});

it("keeps anatomical arcs on a translated torso facing along +X", () => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0, 1]) positions.push(1.92,y,3.1, 1.92,y,2.8, 2.12,y,2.8, 2.12,y,3.1);
  for (let i: number = 0; i < 4; ++i) {
    const j: number = (i + 1) % 4;
    indices.push(i,i + 4,j,j,i + 4,j + 4);
  }
  const center = { x: 2, y: 0.5, z: 3 };
  const leftUpperLeg = { x: 2, y: 0.15, z: 2.9 };
  const rightUpperLeg = { x: 2, y: 0.16, z: 3.1 };
  const pairs = [["leftUpperLeg", "rightUpperLeg"]] as const;
  const result = Wearer.section({ positions, indices, joints: { leftUpperLeg, rightUpperLeg }, pairs }, center);
  assert.ok(result.success);
  assert.ok(nclose(result.value.frontLeft, 0.32, 1e-12));
  assert.ok(nclose(result.value.frontRight, 0.22, 1e-12));
  assert.ok(nclose(result.value.backLeft, 0.28, 1e-12));
  assert.ok(nclose(result.value.backRight, 0.18, 1e-12));
  for (const joints of [{ leftUpperLeg }, { leftUpperLeg, rightUpperLeg: leftUpperLeg }])
    assert.ok(!Wearer.section({ positions, indices, joints, pairs }, center).success);
});

it("faces a cut across the nearest pair of joints, whatever the wearer calls them", () => {
  // The hips lie along X and the elbows along Z, as in a body turned at its waist.
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0, 1]) positions.push(-0.1, y, -0.08, 0.2, y, -0.08, 0.2, y, 0.12, -0.1, y, 0.12);
  for (let i: number = 0; i < 4; ++i) {
    const j: number = (i + 1) % 4;
    indices.push(i, i + 4, j, j, i + 4, j + 4);
  }
  const wearer: IAutoMovieGarmentWearer = {
    positions, indices,
    joints: {
      nearHip: { x: 0.1, y: 0.1, z: 0 }, offHip: { x: -0.1, y: 0.1, z: 0 },
      nearElbow: { x: 0, y: 0.9, z: -0.05 }, offElbow: { x: 0, y: 0.9, z: 0.05 },
    },
    pairs: [["nearHip", "offHip"], ["nearElbow", "offElbow"]],
  };
  const low = Wearer.section(wearer, { x: 0, y: 0.2, z: 0 });
  const high = Wearer.section(wearer, { x: 0, y: 0.8, z: 0 });
  assert.ok(low.success && high.success);
  assert.ok(nclose(low.value.frontLeft, 0.32, 1e-12));
  // Up there +X is in front and -Z on the left.
  assert.ok(nclose(high.value.frontLeft, 0.28, 1e-12));
  assert.ok(nclose(high.value.backRight, 0.22, 1e-12));
});

it("closes a split waist only over a declared seam on both sides of the cut", () => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0, 1])
    positions.push(-1,y,-1, 1,y,-1, 1,y,1, -1,y,1, -1,y,-1);
  for (let i: number = 0; i < 4; ++i)
    indices.push(i, i + 5, i + 1, i + 1, i + 5, i + 6);
  const split: IAutoMovieGarmentWearer = { positions, indices, joints: {} };
  const center = { x: 0, y: 0.5, z: 0 };
  assert.ok(!Wearer.section(split, center).success);
  const sources = [0, 1].map((id: number) => ({ domain: "torso", id }));
  const vertices: (number | null)[] = [0, null, null, null, 0, 1, null, null, null, 1];
  const sewn: IAutoMovieGarmentWearer = { ...split, physicalVertices: { sources, vertices } };
  const measured = Wearer.section(sewn, center);
  assert.ok(measured.success);
  assert.ok(nclose(measured.value.frontLeft, 2, 1e-12));
  vertices[9] = null;
  assert.ok(!Wearer.section(sewn, center).success);
  vertices[9] = 1;
  positions[27] = -2;
  assert.ok(!Wearer.section(sewn, center).success);
});

it("requires the native skin hip landmarks and their anatomical handedness", () => {
  const { skin } = bindHumanTube(false);
  const restBones = skin.restBones.filter(({ bone }) => bone !== "leftUpperLeg" && bone !== "rightUpperLeg");
  assert.ok(!Wearer.prepare({ ...skin, restBones }).success);
  const reflected = skin.restBones.map((bone) => ({
    ...bone, worldPosition: { ...bone.worldPosition, z: -bone.worldPosition.z },
  }));
  assert.ok(!Wearer.prepare({ ...skin, restBones: reflected }).success);
});

for (const sides of [16, 32])
  it(`shares one rest index for the rings and measures of a ${sides}-sided trunk`, () => {
    const { skin } = bindHumanTube(false);
    const positions: number[] = [];
    const rows: number[] = [];
    for (const y of [0, 1.5])
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = (2 * Math.PI * i) / sides;
        positions.push(0.2 * AutoMovieGeometryMath.cos(angle), y, 0.2 * AutoMovieGeometryMath.sin(angle));
      }
    for (let i: number = 0; i < sides; ++i) {
      const next: number = (i + 1) % sides;
      rows.push(i, i + sides, next, next, i + sides, next + sides);
    }
    let reads: number = 0;
    const indices = new Proxy(rows, {
      get(target, key): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const prepared: IAutoMovieHumanPreparedSkin = {
      ...skin, bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
      coordinates: new Float64Array(positions.length), owners: ["trunk"],
    };
    const binding = Wearer.prepare(prepared);
    assert.ok(binding.success);
    const atBind: number = reads;
    // Validate a declared physical row before the first tape, even if
    // the first use of the binding is on a pose.
    const seam = Wearer.prepare({
      ...prepared, bodyMesh: {
        ...prepared.bodyMesh, physicalVertices: {
          sources: [{ domain: "trunk", id: 0 }],
          vertices: Array.from({ length: positions.length / 3 }, (_, i) => i === 0 ? 0 : null),
        },
      },
    });
    assert.ok(seam.success);
    assert.equal(reads, 0);
    assert.throws(() => Wearer.prepare({
      ...prepared, bodyMesh: {
        ...prepared.bodyMesh, physicalVertices: { sources: [], vertices: [] },
      },
    }), /one seam reference per wearer vertex/u);
    const { neutral, measure } = binding.value;
    const rings = neutral.rings;
    assert.ok(rings?.trunk);
    const afterRings: number = reads;
    assert.equal(neutral.rings, rings);
    // The trunk has no arms or legs, so even failed tapes reuse the same index.
    const first = measure();
    assert.ok(!first.success);
    assert.deepEqual(measure(), first);
    assert.deepEqual([atBind, afterRings, reads], [0, rows.length, rows.length]);
  });
