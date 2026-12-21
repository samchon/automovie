import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { listHumanArmCloseups } from "./listHumanArmCloseups";
import { listHumanCaptureBodyCombinations } from "./listHumanCaptureBodyCombinations";

test("arm inspection pairs regional cameras without changing the clinical pose", () => {
  const entries = listHumanCaptureBodyCombinations(prepareHumanSkinTube(false).skin.skeleton);
  const frames = listHumanArmCloseups(entries);
  assert.equal(frames.length, 46);
  for (let i = 0; i < frames.length; i += 2) {
    const a = frames[i]!, b = frames[i + 1]!;
    assert.equal(a.entry, entries[a.entryIndex]);
    assert.equal(a.entry, b.entry);
    assert.equal(a.region, b.region);
    assert.notEqual(a.view.name, b.view.name);
  }
  assert.equal(frames[2]!.entry.name, "elbow-full-flexion");
  assert.equal(frames[20]!.entry.name, "fist");
  assert.equal(frames[44]!.region?.centre, "leftUpperArm");
  assert.throws(() => listHumanArmCloseups(entries.filter((entry) => entry.name !== "fist")),
    /Missing arm inspection view fist/);
});
