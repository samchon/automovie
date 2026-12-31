import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanJointRange,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import { stateHumanSkinRig } from "../skin-rig/stateHumanSkinRig";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { armBall } from "./armBall";
import { girdleLaw } from "./girdleLaw";
import { installShoulderBorder } from "./installShoulderBorder";
import { shoulderBorder } from "./shoulderBorder";

const context: IAutoMovieCompilerQueryContext = {
  digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
  size: () => assert.fail(),
  member: () => assert.fail(),
  index: () => assert.fail(),
  service: () => assert.fail(),
};

function session() {
  let sweeps: number = 0;
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      const held = new Map<string, ReturnType<typeof definition.execute>>();
      return (current, key) => {
        const digest: string = current.digest(key.input);
        const hit = held.get(digest);
        if (hit) return hit;
        ++sweeps;
        const result = definition.execute(current, structuredClone(key));
        held.set(digest, result);
        return result;
      };
    },
  };
  return { read: installShoulderBorder(registry)(context), count: () => sweeps };
}

test("a shoulder sweep depends on side, axis, reference and follower rows alone", () => {
  const { read, count } = session();
  const law = girdleLaw(HUMAN_JOINT_FOLLOWS[0]!, "left", HUMAN_JOINT_LIMITS.leftShoulder!);
  const other = { ...law, whole: { ...law.whole, id: "another raise" }, axes: law.axes.slice(0, 1) };
  const first = read("left", law);
  assert.deepEqual(first, shoulderBorder("left", law));
  assert.deepEqual(read("left", structuredClone(other)), first);
  assert.equal(count(), 1);
  const tilted = { x: 0, y: 0.6, z: 0.8 };
  for (const changed of [
    { ...law, axes: [{ ...law.axes[0]!, direction: tilted }] },
    { ...law, coupling: { ...law.coupling, from: tilted } },
    { ...law, coupling: { ...law.coupling, rows: [{ angle: 0, follower: 0 }] } },
    null,
  ]) assert.deepEqual(read("left", changed), shoulderBorder("left", changed));
  assert.deepEqual(read("right", null), shoulderBorder("right", null));
  assert.equal(count(), 6);
  assert.deepEqual(read("left", law), first);
  assert.equal(count(), 6);
  // Reverse the interior direction for the first five degrees so the
  // search starts outside the allowed region and loses its bracket.
  const plain = read("left", null);
  const mean = AutoMovieGeometryQuaternion.rotateVector(armBall("left").rotation, plain.pole);
  const direction = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(mean, { x: 0, y: 0, z: 1 }));
  const reversed = {
    axes: [{ direction }],
    coupling: {
      from: plain.pole,
      rows: [{ angle: 0, follower: 180 }, { angle: 5, follower: 0 }, { angle: 180, follower: 0 }],
    },
  };
  assert.throws(() => read("left", reversed), /left.*bracket/u);
  assert.deepEqual(read("left", law), first);
  assert.equal(count(), 7);
});

test("moving a pivot keeps both shoulder sweeps and a unilateral limit invalidates only its own", () => {
  const { read, count } = session();
  let direct: number = 0;
  const fresh: typeof shoulderBorder = (side, law) => {
    ++direct;
    return shoulderBorder(side, law);
  };
  const pose: IAutoMovieRigPose = {
    root: null,
    values: [
      { coordinate: { of: "leftUpperArm", axis: "y" }, value: -130 },
      { coordinate: { of: "rightUpperArm", axis: "y" }, value: 120 },
    ],
  };
  function build(x: number, locked: boolean, readBorder: typeof shoulderBorder): IAutoMovieSkinRig {
    const bones: IHumanBone[] = ["hips", "leftShoulder", "leftUpperArm", "rightShoulder", "rightUpperArm"]
      .map((bone, i) => ({
        bone,
        parent: i === 0 ? null : i % 2 ? "hips" : i === 2 ? "leftShoulder" : "rightShoulder",
        rest: {
          translation: { x: i === 1 ? x : 0, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 },
        },
        constraint: locked && bone === "leftShoulder"
          ? { ...HUMAN_JOINT_LIMITS.leftShoulder!, abduction: { min: 0, max: 0 } }
          : HUMAN_JOINT_LIMITS[bone] ?? null,
      }));
    return stateHumanSkinRig({
      skeleton: { id: "arms", bones, helpers: [], floors: [], follows: [...HUMAN_JOINT_FOLLOWS] },
      jointAxes: {}, restFrames: {}, expressionJoints: [], readBorder,
    });
  }
  for (const [x, locked, expected] of [
    [0.2, false, 2], [0.3, false, 2], [0.3, true, 3], [0.2, false, 3],
  ] as const) {
    const actual: IAutoMovieSkinRig = build(x, locked, read);
    const control: IAutoMovieSkinRig = build(x, locked, fresh);
    assert.deepEqual(actual, control);
    const a = AutoMovieGeometryRigPoseOperations.prepareRigPoser(actual);
    const b = AutoMovieGeometryRigPoseOperations.prepareRigPoser(control);
    assert.deepEqual(a.pose(pose), b.pose(pose));
    assert.deepEqual(AutoMovieGeometryRigPoseOperations.checkRigPose(a.rig, pose), AutoMovieGeometryRigPoseOperations.checkRigPose(b.rig, pose));
    assert.equal(count(), expected);
  }
  assert.equal(direct, 8);
});

test("a range edit reuses the jaw and reads the generated stations once", () => {
  const { params, mass } = HUMAN_TEST_PEOPLE.averageMan;
  const events: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }) {
      if (type === "execute" || type === "reuse") events.push(name + "." + type);
    },
  });
  function read(jointRanges: readonly IAutoMovieHumanJointRange[], head = params.head) {
    events.length = 0;
    const result = compiler.model.product({
      type: "human", id: "person", massKg: mass,
      parameters: { ...params, head, body: { ...params.body, jointRanges } },
    }, { type: "rig" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    for (const query of ["human.admittedParameters", "human.rigPlacement", "human.parameterRig"])
      assert.equal(events.filter((event) => event.startsWith(query + ".")).length, 1, query);
    return result;
  }
  try {
    const initial = read([]);
    assert.ok(events.includes("human.jaw.execute"));
    const knee = read([{ joint: "leftLowerLeg", flexion: { min: 0, max: 90 } }]);
    assert.ok(events.includes("human.jaw.reuse"));
    assert.ok(!events.includes("human.shoulderBorder.execute"));
    assert.deepEqual(knee.value.ends, initial.value.ends);
    assert.deepEqual(knee.value.relations, initial.value.relations);
    assert.notDeepEqual(knee.value.joints, initial.value.joints);
    const lock = [{ joint: "leftShoulder", abduction: { min: 0, max: 0 } }] as const;
    const shoulder = read(lock);
    assert.ok(events.includes("human.jaw.reuse"));
    assert.ok(events.includes("human.shoulderBorder.execute"));
    const head = structuredClone(params.head);
    head.face.mouth.dentition = { occlusalCant: 5, missing: ["lower.left.centralIncisor", "lower.right.centralIncisor"] };
    read(lock, head);
    assert.ok(events.includes("human.jaw.execute"));
    assert.deepEqual(read(lock), shoulder);
    assert.deepEqual(read([]), initial);
  } finally {
    compiler.close();
  }
});
