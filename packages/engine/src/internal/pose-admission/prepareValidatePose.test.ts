import { createSkeleton } from "../../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { createValidPose } from "../../../../../tooling/test-runner/src/support/engine/createValidPose";
import { joint } from "../../../../../tooling/test-runner/src/support/engine/joint";
import { makePose } from "../../../../../tooling/test-runner/src/support/engine/makePose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { prepareValidatePose } from "./prepareValidatePose";

test("appends skewed pose diagnostics in input order and resets joint membership for each read", () => {
  const read = prepareValidatePose(createSkeleton());
  const borrowed = new AutoMovieEngineViolationCollector();
  const pose = {
    ...makePose([
      joint("jaw", { flexion: 10 }),
      joint("leftLowerArm", { flexion: 30 }),
      joint("leftLowerArm", { flexion: 60 }),
    ], {
      translation: { x: 0, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 0, z: 1 },
    }),
    skeleton: "other",
  };
  assert.equal(read({ pose, collector: borrowed, path: "take.pose" }), borrowed);
  assert.deepEqual(
    borrowed.items.map(({ kind, path }) => [kind, path]),
    [
      ["type", "take.pose.skeleton"],
      ["range", "take.pose.root.scale.y"],
      ["type", "take.pose.joints[0].bone"],
      ["type", "take.pose.joints[2].bone"],
    ],
  );
  const next = read({ pose: makePose([joint("leftLowerArm", { flexion: 60 })]) });
  assert.notEqual(next, borrowed);
  assert.deepEqual(next.items, []);
  assert.equal(borrowed.items.length, 4);
});

void test("uses the rig's elbow range, falling back to the authored default", () => {
  const skeleton = createSkeleton();
  const atFlexion = (flexion: number) => makePose([joint("leftLowerArm", { flexion })]);
  const standard = prepareValidatePose(skeleton);
  assert.equal(standard({ pose: createValidPose() }).toValidation().success, true);
  assert.deepEqual(standard({ pose: atFlexion(150) }).items, []);
  assert.deepEqual(
    standard({ pose: atFlexion(175) }).items.map(({ kind, path }) => [kind, path]),
    [["rom", "$input.joints[0].flexion"]],
  );
  const custom = {
    ...skeleton,
    bones: skeleton.bones.map((bone) => bone.bone === "leftLowerArm"
      ? { ...bone, constraint: { flexion: { min: 0, max: 200 }, abduction: null, twist: null } }
      : bone),
  };
  assert.equal(
    prepareValidatePose(custom)({ pose: atFlexion(175) }).toValidation().success,
    true,
  );
});

void test("reports a non-unit root quaternion without rejecting a translated unit root", () => {
  const read = prepareValidatePose(createSkeleton());
  const root = {
    translation: { x: 1, y: -3, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  assert.deepEqual(read({ pose: makePose([], root) }).items, []);
  const invalid = { ...root, rotation: { ...root.rotation, w: 2 } };
  assert.deepEqual(
    read({ pose: makePose([], invalid) }).items.map(({ kind, path }) => [kind, path]),
    [["range", "$input.root.rotation"]],
  );
});
