import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanClinicalRig } from "../../internal/test/skin-rig/createHumanClinicalRig";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

test("the sweep keeps only distinct nonzero angles and covers both sides", (): void => {
  const ranges = { flexion: [0, 40], twist: [-20, -10] } as const;
  const bones = ["spine", "leftLowerArm", "rightLowerArm"] as const;
  const entries: IHumanCapturePoseEntry[] = sweepHumanCaptureJoints(
    createHumanClinicalRig(Object.fromEntries(bones.map((bone) => [bone, ranges]))),
  );
  assert.deepEqual(
    entries.map(({ name }) => name),
    bones.flatMap((bone) => ["flexion20", "flexion40", "twist-20", "twist-15", "twist-10"].map((step) => `${bone}.${step}`)),
  );
  const told = (name: string): (string | number | undefined)[][] =>
    entries.find((entry) => entry.name === name)!.values.map(({ coordinate: { of, axis }, value }) => [of, axis, value]);
  // An axis whose range has no zero stays at rest while another one turns.
  assert.deepEqual(told("rightLowerArm.flexion20"), [["rightLowerArm", "flexion", 20]]);
  assert.deepEqual(told("rightLowerArm.twist-15"), [["rightLowerArm", "flexion", 0], ["rightLowerArm", "twist", -15]]);
});
