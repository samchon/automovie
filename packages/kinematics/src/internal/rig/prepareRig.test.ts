import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRig } from "./prepareRig";

test("a rig that is to keep its ranges names the joints that state none", () => {
  const rest = Transform.identity();
  const skeleton = { id: "model", bones: [
    { bone: "hips" as const, parent: null, constraint: null, rest },
    { bone: "leftLowerLeg" as const, parent: "hips" as const, constraint: null, rest },
    { bone: "jaw" as const, parent: "hips" as const, constraint: null, rest },
  ] };
  const told = (input: Parameters<typeof prepareRig>[0]) => prepareRig(input).warnings?.map(({ kind, value }) => [kind, value]);
  assert.equal(told({ skeleton }), undefined);
  assert.deepEqual(told({ skeleton, clampToRom: true }), [["missing", ["leftLowerLeg", "jaw"]]]);
  assert.deepEqual(told({ skeleton, expressionJoints: [{ channel: "jawOpen", joint: "jaw", flexion: 20, abduction: 0, twist: 0 }] }),
    [["missing", ["jaw"]]]);
  const rig = prepareRig({ skeleton, clampToRom: true });
  assert.ok(rig.success);
  const bent = rig.value.read({ pose: { skeleton: "model", root: null, joints: [{ bone: "leftLowerLeg", flexion: 200, abduction: null, twist: null }] } });
  assert.equal(bent.value?.pose.joints[0]!.flexion, 200);
});

test("sparse reads retain parent order and detach the rest hierarchy", () => {
  const rest = Transform.identity();
  rest.translation.y = 1;
  const result = prepareRig({ skeleton: { id: "model", bones: [
    { bone: "spine", parent: "hips", constraint: null, rest },
    { bone: "hips", parent: null, constraint: null, rest },
  ] } });
  assert.ok(result.success);
  rest.translation.y = 10;
  const input = { pose: { skeleton: "model", joints: [], root: null } };
  const first = result.value.read(input);
  assert.ok(first.success);
  assert.deepEqual(first.value.bones.map((bone) => bone.bone), ["hips", "spine"]);
  assert.equal(first.value.bones[1]?.worldPosition.y, 2);
  first.value.bones[0]!.worldPosition.y = -10;
  assert.equal(result.value.read(input).value?.bones[0]?.worldPosition.y, 1);
});
