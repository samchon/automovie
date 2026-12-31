import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, it, onTestFinished } from "vitest";

import { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { figureShares } from "../figure-rig/figureShares";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { flankHumanRibs } from "../test/skin-rig/flankHumanRibs";
import { prepareHumanMasterSkin } from "../test/skin-rig/prepareHumanMasterSkin";
import { readHumanSkinMeasures } from "../test/skin-rig/readHumanSkinMeasures";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { inspectHumanStageMesh } from "../test/stage-witness/inspectHumanStageMesh";
import type { IHumanSkinContour } from "./IHumanSkinContour";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { garmentWearerOwners } from "./garmentWearerOwners";
import { poseGarmentWearer } from "./poseGarmentWearer";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

// An inward sleeve still has opposite edge traversals. Orient the chords
// by the actual faces, then measure the area around the cutting normal.
function checkOuterLoop(
  name: string,
  { points, chords, faces }: IHumanSkinContour,
  up: IAutoMovieVector3,
  normal: (face: number) => AutoMovieVector3Tuple,
): void {
  const balance = new Int32Array(points.length);
  const origin = points[0]!;
  let twiceArea = 0;
  for (const [i, [a, b]] of chords.entries()) {
    const from = points[a]!, to = points[b]!;
    const [x, y, z] = normal(faces[i]!);
    const tangent = AutoMovieGeometryVector3.cross(up, { x, y, z });
    const sign = Math.sign(AutoMovieGeometryVector3.dot(tangent, AutoMovieGeometryVector3.subtract(to, from)));
    assert.ok(sign, `${name} has no tangent at face ${faces[i]}`);
    balance[a]! += sign;
    balance[b]! -= sign;
    twiceArea += sign * AutoMovieGeometryVector3.dot(up, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(from, origin), AutoMovieGeometryVector3.subtract(to, origin)));
  }
  assert.equal(balance.findIndex((n) => n !== 0), -1, `${name} has an unpaired chord`);
  assert.ok(twiceArea > 0, `${name} has signed area ${twiceArea / 2}`);
}

it("distinguishes an inward loop from an outward one with the same paired edges", () => {
  const loop: IHumanSkinContour = {
    points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    chords: [[0, 1], [2, 1], [2, 0]],
    faces: [0, 1, 2],
  };
  const up = { x: 0, y: 0, z: 1 };
  const outward: AutoMovieVector3Tuple[] = [[0, -1, 0], [1, 1, 0], [-1, 0, 0]];
  checkOuterLoop("control", loop, up, (i) => outward[i]!);
  assert.throws(() => checkOuterLoop("inside", loop, up, (i) => {
    const [x, y, z] = outward[i]!;
    return [-x, -y, -z];
  }), /inside has signed area -0.5/);
});

// The tube has shared wrist rows and a continuous neck, but no joined
// shoulder socket, jaw or pelvic saddle. Keep those three on the survey.
it("tracks the registered tube neck and wrist against a remote knee through a turn and return", () => {
  checkJoinSections(bindHumanTube(false).skin, "tube");
});

function checkJoinSections(skin: IAutoMovieHumanPreparedSkin, form: "tube" | "survey"): void {
  const instance = skin.instantiate();
  onTestFinished(() => instance.dispose());
  const rest = instance.positions().slice();
  const indices = skin.bodyMesh.indices!;
  const mesh = { positions: rest, indices, physicalVertices: skin.bodyMesh.physicalVertices };
  const representatives = AutoMovieGeometryGarment.garmentWearerRows(mesh) ?? null;
  const physical = (v: number) => representatives?.[v] ?? v;
  const cut = prepareHumanSkinContours(mesh, representatives);
  const at = (name: string) => skin.restBones.find(({ bone }) => bone === name)!.worldPosition;
  // Intersect physical triangles at the registered joints. A transverse
  // limb cut follows its bone. The pelvis and both thighs share one level.
  function section(name: string, end?: string): readonly number[] {
    const p = at(name);
    const up = end ? AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(at(end), p)) : { x: 0, y: 1, z: 0 };
    const left = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(up, { x: 1, y: 0, z: 0 }));
    const tape = findHumanSkinTape(cut(p, up), p, { up, left, front: AutoMovieGeometryVector3.cross(left, up) });
    assert.ok(tape && AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, tape.hull) > 0, name);
    checkOuterLoop(name, tape.contour, up, faceNormal);
    return tape.contour.faces;
  }
  const point = (v: number): AutoMovieVector3Tuple => [rest[3 * v]!, rest[3 * v + 1]!, rest[3 * v + 2]!];
  const rows = (face: number): number[] => [indices[3 * face]!, indices[3 * face + 1]!, indices[3 * face + 2]!];
  function faceNormal(face: number): AutoMovieVector3Tuple {
    const [a, b, c] = rows(face).map(point);
    return AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!));
  }
  const knee = section("rightLowerLeg");
  const outside = new Map<number, AutoMovieVector3Tuple>();
  for (const face of knee) for (const v of rows(face)) outside.set(physical(v), point(v));
  assert.ok(outside.size);
  const bands: [string, readonly number[]][] = [
    ["neck to shoulder", section("neck")], ["wrist to hand", section("leftHand", "leftLowerArm")],
  ];
  if (form === "survey") {
    // Bracket the actual saddle between the spine and the middle of
    // the thigh. One cut per height sees the trunk and both legs together.
    const allowed = garmentWearerOwners(skin.owners);
    const level = (y: number) => cut({ x: 0, y, z: 0 }, { x: 0, y: 1, z: 0 }).filter(({ faces }) =>
      faces.every((face) => rows(face).every((v) => allowed[skin.coordinates[3 * v]!])));
    let upper = at("spine").y, lower = (at("leftUpperLeg").y + at("leftLowerLeg").y) / 2;
    let trunk = level(upper), thighs = level(lower);
    assert.ok(upper > lower && trunk.length === 1 && thighs.length === 2);
    while (upper - lower > HUMAN_SKIN_ACCURACY) {
      const y = (upper + lower) / 2;
      const parts = level(y);
      if (parts.length === 1) {
        upper = y;
        trunk = parts;
      } else {
        assert.equal(parts.length, 2, `hip at ${y} m`);
        lower = y;
        thighs = parts;
      }
    }
    for (const loop of [...trunk, ...thighs])
      checkOuterLoop(`hip at ${loop.points[0]!.y} m`, loop, { x: 0, y: 1, z: 0 }, faceNormal);
    const saddle = [...trunk, ...thighs].flatMap(({ faces }) => faces);
    bands.push(["jaw to neck", section("head")], ["shoulder to arm", section("leftUpperArm", "leftLowerArm")],
      ["hip to thigh", saddle]);
  }
  // A second chart can meet a cut vertex without contributing a chord.
  const observed = new Set([...outside.keys(), ...bands.flatMap(([, faces]) => faces.flatMap(rows).map(physical))]);
  const copies = [...new Set(indices)].filter((v) => physical(v) !== v && observed.has(physical(v)));
  const readers = bands.map(([feature, faces]) => {
    // Only the material addresses are reused. Recutting a posed mesh
    // could silently exchange a displaced triangle for its neighbour.
    const ids = [...new Set([...faces, ...knee])];
    const vertices = [...new Set(ids.flatMap(rows))];
    const local: Map<number, number> = new Map(vertices.map((v, i) => [v, i] as const));
    const triangles = ids.flatMap(rows).map((v) => local.get(v)!);
    const normals = ids.map(faceNormal);
    return (posed: Float64Array, turn: number) => {
      const report = inspectHumanStageMesh("posedSkin", {
        positions: vertices.flatMap((v) => [posed[3 * v]!, posed[3 * v + 1]!, posed[3 * v + 2]!]),
        indices: triangles, physicalVertices: vertices.map(physical),
      }, {
        expectClosed: false,
        expectedOutward: (_, i) => normals[i]!,
        outside: { feature, points: outside, tolerance: HUMAN_SKIN_ACCURACY },
      });
      const context = JSON.stringify({ feature, turn, outside: report.outside, findings: report.findings });
      assert.ok(!report.findings.some(({ kind }) => kind === "stageDrift" || kind === "missingRow" ||
        kind === "duplicateFace" || kind === "degenerateFace"), context);
      assert.equal(report.reversedFaces, 0, context);
      assert.equal(report.selfIntersections, 0, context);
      assert.equal(report.nonManifoldEdges, 0, context);
      assert.ok(report.outside && report.outside.distance <= HUMAN_SKIN_ACCURACY, context);
      // A moving wrist cannot demonstrate that a cervical band moved.
      // Check the specific material rows of each cut, excluding the knee.
      if (turn !== 0) {
        const moved: boolean = faces.some((face) => rows(face).some((v) =>
          !outside.has(physical(v)) && (
            posed[3 * v] !== rest[3 * v] ||
            posed[3 * v + 1] !== rest[3 * v + 1] ||
            posed[3 * v + 2] !== rest[3 * v + 2]
          )));
        assert.ok(moved, `${feature} remained at rest through the ${turn} degree turn despite the requested joint offsets`);
      }
      if (turn === 0) for (const v of vertices)
        assert.deepEqual([posed[3 * v], posed[3 * v + 1], posed[3 * v + 2]], point(v), context);
    };
  });
  const division = figureShares({ limits: HUMAN_JOINT_LIMITS }).find(({ id }) => id === "headTurn")!;
  const offsets = [
    { of: "leftUpperArm", axis: "x" }, { of: "leftHand", axis: "flexion" },
    { of: "leftUpperLeg", axis: "abduction" },
  ].map((coordinate) => {
    const neutral: number | null = instance.valueOf(coordinate);
    assert.ok(neutral !== null, JSON.stringify(coordinate));
    return { coordinate, value: neutral + 10 };
  });
  for (const turn of [0, 26, 30, 45, 0]) {
    const values = turn === 0 ? [] : [
      ...division.parts.map(({ coordinate, share }) => ({ coordinate, value: turn * share! })),
      ...offsets,
    ];
    const pose = instance.applyPose({ root: null, values });
    assert.ok(pose.success, JSON.stringify(pose));
    for (const { coordinate, value } of values)
      assert.ok(Math.abs(instance.valueOf(coordinate)! - value) < 1e-9, JSON.stringify({ coordinate, value, pose }));
    const posed = instance.positions();
    if (turn) assert.ok(posed.some((value, i) => value !== rest[i]));
    for (const v of copies) for (let axis = 0; axis < 3; ++axis)
      assert.equal(posed[3 * v + axis], posed[3 * physical(v) + axis],
        `chart row ${v} separated from ${physical(v)} at ${turn} degrees`);
    for (const read of readers) read(posed, turn);
  }
}

describe("the finished survey skin", (): void => {
  useHumanTestSharedStore();
  let skin: IAutoMovieHumanPreparedSkin;
  beforeAll((): void => {
    skin = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman);
  }, 900_000);

  /** The middle of the waist, as the wearer's own measures find it. */
  function waistOf(bound: AutoMovieHumanGarmentWearer.IBinding): AutoMovieHumanGarmentWearer.IMeasurement["waist"] {
    const taken = bound.measure();
    if (!taken.success) assert.fail(JSON.stringify(taken.errors));
    return taken.value.waist;
  }

  it("opens the fitting stance with one released skin instance and preserves the rest rows", () => {
    const instances: IAutoMovieHumanSkinInstance[] = [];
    const binding = AutoMovieHumanGarmentWearer.prepare(skin);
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

  it("follows one finger's physical section through flexion and reopening without changing its neighbour's line", () => {
    const fitted = AutoMovieHumanGarmentWearer.prepare(skin);
    assert.ok(fitted.success);
    const instance = skin.instantiate();
    onTestFinished(() => instance.dispose());
    const read = () => {
      const posed = fitted.value.pose(instance, instance.poseRevision);
      if (!posed.success) assert.fail(JSON.stringify(posed.errors));
      const index = posed.value.rings?.leftIndex, middle = posed.value.rings?.leftMiddle;
      assert.ok(index && middle);
      const first = posed.value.joints.leftIndexProximal!, next = posed.value.joints.leftIndexIntermediate!;
      const direction = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(next, first));
      const center = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(first, next), 0.5);
      assert.deepEqual(index.line.slice(0, 2), [first, next]);
      for (const p of index.points)
        assert.ok(Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(p, center), direction)) < 1e-12);
      return { index, middle };
    };
    const initial = read();
    const coordinate = { of: "leftIndexProximal", axis: "flexion" };
    const neutral = instance.valueOf(coordinate);
    assert.ok(neutral !== null);
    assert.ok(instance.applyPose({ root: null, values: [{ coordinate, value: neutral + 10 }] }).success);
    const bent = read();
    assert.notDeepEqual(bent.index.line, initial.index.line);
    assert.notDeepEqual(bent.index.points, initial.index.points);
    assert.notDeepEqual(bent.index.front, initial.index.front);
    assert.deepEqual(bent.middle.line, initial.middle.line);
    assert.deepEqual(bent.middle.front, initial.middle.front);
    assert.ok(instance.applyPose({ root: null, values: [] }).success);
    assert.deepEqual(read(), initial);
  });

  it("tracks the same five join sections and a remote knee through turns, bends and return", () => {
    checkJoinSections(skin, "survey");
  });

  it("keeps a prior posed snapshot and rejects stale pose and skin generations", () => {
    const bound = AutoMovieHumanGarmentWearer.prepare(skin);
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
    const bound = AutoMovieHumanGarmentWearer.prepare(skin);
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
        position: AutoMovieGeometryQuaternion.rotateVector(tilt, restRoot.position),
        rotation: AutoMovieGeometryQuaternion.multiply(tilt, restRoot.rotation),
      } });
      const pose = bound.value.pose(instance, instance.poseRevision);
      assert.ok(pose.success);
      const tilted = AutoMovieHumanGarmentWearer.section(pose.value, { x: center.x, y: -center.z, z: center.y });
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
  const bound = AutoMovieHumanGarmentWearer.prepare({ ...skin, coordinates, owners: names });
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
    const result = AutoMovieHumanGarmentWearer.section(wearer,{x:0,y,z:0});
    assert.ok(result.success);
    assert.ok(nclose(result.value.frontLeft,0.32,1e-12));
    assert.ok(nclose(result.value.frontRight,0.22,1e-12));
    assert.ok(nclose(result.value.backLeft,0.28,1e-12));
    assert.ok(nclose(result.value.backRight,0.18,1e-12));
  }
  assert.ok(!AutoMovieHumanGarmentWearer.section({...wearer,indices:indices.slice(3)},{x:0,y:0.5,z:0}).success);
  assert.ok(!AutoMovieHumanGarmentWearer.section(wearer,{x:0.3,y:0.5,z:0}).success);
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
  const result = AutoMovieHumanGarmentWearer.section({ positions, indices, joints: { leftUpperLeg, rightUpperLeg }, pairs }, center);
  assert.ok(result.success);
  assert.ok(nclose(result.value.frontLeft, 0.32, 1e-12));
  assert.ok(nclose(result.value.frontRight, 0.22, 1e-12));
  assert.ok(nclose(result.value.backLeft, 0.28, 1e-12));
  assert.ok(nclose(result.value.backRight, 0.18, 1e-12));
  for (const joints of [{ leftUpperLeg }, { leftUpperLeg, rightUpperLeg: leftUpperLeg }])
    assert.ok(!AutoMovieHumanGarmentWearer.section({ positions, indices, joints, pairs }, center).success);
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
  const low = AutoMovieHumanGarmentWearer.section(wearer, { x: 0, y: 0.2, z: 0 });
  const high = AutoMovieHumanGarmentWearer.section(wearer, { x: 0, y: 0.8, z: 0 });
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
  assert.ok(!AutoMovieHumanGarmentWearer.section(split, center).success);
  const sources = [0, 1].map((id: number) => ({ domain: "torso", id }));
  const vertices: (number | null)[] = [0, null, null, null, 0, 1, null, null, null, 1];
  const sewn: IAutoMovieGarmentWearer = { ...split, physicalVertices: { sources, vertices } };
  const measured = AutoMovieHumanGarmentWearer.section(sewn, center);
  assert.ok(measured.success);
  assert.ok(nclose(measured.value.frontLeft, 2, 1e-12));
  vertices[9] = null;
  assert.ok(!AutoMovieHumanGarmentWearer.section(sewn, center).success);
  vertices[9] = 1;
  positions[27] = -2;
  assert.ok(!AutoMovieHumanGarmentWearer.section(sewn, center).success);
});

it("requires the native skin hip landmarks and their anatomical handedness", () => {
  const { skin } = bindHumanTube(false);
  const restBones = skin.restBones.filter(({ bone }) => bone !== "leftUpperLeg" && bone !== "rightUpperLeg");
  assert.ok(!AutoMovieHumanGarmentWearer.prepare({ ...skin, restBones }).success);
  const reflected = skin.restBones.map((bone) => ({
    ...bone, worldPosition: { ...bone.worldPosition, z: -bone.worldPosition.z },
  }));
  assert.ok(!AutoMovieHumanGarmentWearer.prepare({ ...skin, restBones: reflected }).success);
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
    const binding = AutoMovieHumanGarmentWearer.prepare(prepared);
    assert.ok(binding.success);
    const atBind: number = reads;
    // Validate a declared physical row before the first tape, even if
    // the first use of the binding is on a pose.
    const seam = AutoMovieHumanGarmentWearer.prepare({
      ...prepared, bodyMesh: {
        ...prepared.bodyMesh, physicalVertices: {
          sources: [{ domain: "trunk", id: 0 }],
          vertices: Array.from({ length: positions.length / 3 }, (_, i) => i === 0 ? 0 : null),
        },
      },
    });
    assert.ok(seam.success);
    assert.equal(reads, 0);
    assert.throws(() => AutoMovieHumanGarmentWearer.prepare({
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
