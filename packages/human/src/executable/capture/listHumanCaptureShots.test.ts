import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanCaptureShots } from "./listHumanCaptureShots";

test("a repeated caption cannot hide a different pose or framing", () => {
  const first = { name: "reach", pose: { root: null, values: [] } };
  const second = {
    name: "reach",
    pose: { root: null, values: [{ coordinate: { of: "leftArm", axis: "x" }, value: 20 }] },
  };
  const region = { name: "arm", bones: ["leftArm"], from: ["front"] };
  const group = { actions: [first, second], of: [region, { ...region, bones: ["rightArm"] }] };
  const shots = listHumanCaptureShots([group, structuredClone(group)]);
  assert.equal(shots.length, 4);
  assert.equal(new Set(shots.map(({ label }) => label)).size, 4);
  assert.deepEqual(shots.map(({ action }) => action), [first, first, second, second]);
  assert.deepEqual(shots.map(({ region }) => region), [...group.of, ...group.of]);
});
