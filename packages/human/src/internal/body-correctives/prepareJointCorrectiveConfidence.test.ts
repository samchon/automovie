import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareJointCorrectiveConfidence } from "./prepareJointCorrectiveConfidence";

const corners = Int32Array.of(0, 1, 2);
const shares = Float64Array.of(0.5, 0.25, 0.25);

test("shoulder confidence pools twists and follows only the matching clavicle", () => {
  const read = prepareJointCorrectiveConfidence(
    [
      "rightUpperArm", "rightUpperArmTwist1", "leftUpperArm", "rightShoulder",
      "leftShoulder", "chest", "spine", "rightLowerArm",
    ],
    [
      0, 1, 3, 5,
      2, 4, 6, 5,
      0, 1, 7, 4,
      2, 4, 7, 7,
      0, 1, 0, 1,
    ],
    [
      0.25, 0.25, 0.25, 0.25,
      0.5, 0.25, 0.125, 0.125,
      0.25, 0.25, 0.25, 0.25,
      0.25, 0.25, 0.5, 0,
      0.5, 0.5, 0, 0,
    ],
    4,
    Float64Array.from({ length: 15 }, (_, i) => i % 3 === 0 ? 1 : 0),
    Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0),
  );
  const confidence = (i: number) => read(i, corners, shares);
  assert.equal(confidence(0), Math.exp(-2));
  assert.equal(confidence(1), confidence(0));
  assert.equal(confidence(2), 1);
  assert.equal(confidence(3), Math.exp(-0.5));
  assert.equal(confidence(4), 1);
});

test("a fold cannot borrow corrective displacement from its opposing wall", () => {
  const donor = Float64Array.of(1, 0, 0, 0, 1, 0, 0, -1, 0);
  const read = prepareJointCorrectiveConfidence(
    ["hips", "leftUpperLegTwist1", "rightUpperArm", "chest", "head"],
    [0, 1, 2, 3, 1, 1, 4, 4, 0, 1],
    [0.5, 0.5, 0.5, 0.5, 1, 0, 1, 0, 0.5, 0.5],
    2,
    [-1, 0, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0, 0.5, Math.sqrt(0.75), 0],
    donor,
  );
  assert.equal(read(0, corners, shares), 0);
  assert.equal(read(1, corners, shares), 0);
  assert.equal(read(2, corners, shares), 1);
  assert.equal(read(3, corners, shares), 1);
  const oblique = read(4, corners, shares);
  assert.ok(oblique > 0 && oblique < 1);
});

test("a hip contact preserves accepted donor angles and fades toward the tangent", () => {
  const angles = [0, 20, 35, 45, 60, 75, 90, 135];
  const read = prepareJointCorrectiveConfidence(
    ["rightUpperLeg"], new Int32Array(angles.length), new Float64Array(angles.length).fill(1), 1,
    angles.flatMap((angle) => {
      const radians = angle * Math.PI / 180;
      return [Math.cos(radians), Math.sin(radians), 0];
    }),
    Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0),
  );
  const units = angles.map((_, i) => Math.round(65_535 * read(i, corners, shares)));
  assert.deepEqual(units.slice(0, 3), [65_535, 65_535, 65_535]);
  for (let i = 3; i <= 6; ++i) assert.ok(units[i]! < units[i - 1]!);
  assert.deepEqual(units.slice(6), [0, 0]);
});
