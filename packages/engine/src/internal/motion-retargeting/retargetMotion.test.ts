import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { retargetMotion } from "./retargetMotion";

describe("retargetMotion", () => {
  const motion = {
    id: "walk",
    skeleton: "a",
    keyframes: [
      { time: 0, pose: { skeleton: "a", root: { translation: { x: 1, y: 2, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, joints: [] } },
      { time: 1, pose: { skeleton: "a", root: null, joints: [] } },
    ],
  } as never;
  test("rescales root translations, renames the skeleton and derives an id", () => {
    const moved = retargetMotion(motion, "b", 0.5, undefined);
    assert.equal(moved.id, "walk:to:b");
    assert.equal(moved.skeleton, "b");
    assert.deepEqual(moved.keyframes[0]!.pose.root!.translation, { x: 0.5, y: 1, z: -1.5 });
    assert.equal(moved.keyframes[1]!.pose.root, null);
    assert.ok(moved.keyframes.every((k) => k.pose.skeleton === "b"));
  });
  test("keeps a given id", () => {
    assert.equal(retargetMotion(motion, "b", 1, "custom").id, "custom");
  });
});
