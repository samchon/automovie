import assert from "node:assert/strict";
import { test } from "vitest";

import { humanoidBoneOfName } from "../gltf/rig/humanoidBoneOfName";
import { resolveJointName } from "./resolveJointName";

test("resolveJointName reads the joints of any body without stripping Mixamo prefixes globally", (): void => {
  const horse: (name: string) => string | undefined = resolveJointName(
    ["withers", "cannonLeft"],
    (name: string): string | undefined => (name === "T3" ? "withers" : name === "poll" ? "head" : undefined),
  );
  assert.deepEqual(
    ["Withers", "T3", "cannon_left", "mixamorig:Withers", "poll", "hips"].map(horse),
    ["withers", "withers", "cannonLeft", undefined, undefined, undefined],
  );
});

test("resolveJointName puts a requested name before an alias", (): void => {
  const human: (name: string) => string | undefined = resolveJointName(["hips", "pelvis", "chest"], humanoidBoneOfName);
  assert.deepEqual(["mixamorig:Hips", "Pelvis", "Spine1", "Spine"].map(human), ["hips", "pelvis", "chest", undefined]);
});
