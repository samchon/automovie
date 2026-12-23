import type { IAutoMovieBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TEST_BODIES } from "../test/bodies/TEST_BODIES";
import { listChainJoints } from "./listChainJoints";
import { listRigLimbs } from "./listRigLimbs";

function names(limbs: readonly (readonly IAutoMovieBone[])[]): string[] {
  return limbs.map((limb) => limb.map((bone) => bone.bone).join(">"));
}

describe("listRigLimbs", (): void => {
  /**
   * Scenarios:
   *
   * 1. Each body is divided into the limbs its author reads off its joint tree:
   *    the arms, legs and neck of a person, the four legs, tail and neck of a
   *    horse, the wheel and the boom of a machine. A run between two branches,
   *    such as a trunk, is one too.
   * 2. A rig without a branch is one limb from its root to its last joint.
   * 3. No joints are no limbs.
   */
  test("the joint tree alone divides a rig into limbs", (): void => {
    for (const body of TEST_BODIES) {
      const { bones } = body.skeleton();
      assert.deepEqual(names(listRigLimbs({ bones })), body.limbs.map((limb) => limb.map(body.slot).join(">")), body.id);
      const longest = body.limbs.reduce((a, b) => (b.length > a.length ? b : a)).map(body.slot);
      const line = bones
        .filter((bone) => longest.includes(bone.bone))
        .map((bone) => (bone.bone === longest[0] ? { ...bone, parent: null } : bone));
      assert.deepEqual(names(listRigLimbs({ bones: line })), [longest.join(">")], body.id);
    }
    assert.deepEqual(listRigLimbs({ bones: [] }), []);
  });
});

describe("listChainJoints", (): void => {
  /**
   * Scenarios:
   *
   * 1. From the root of each body out to the end of each limb, the chain starts at
   *    the root, holds the whole limb at its end, and each joint carries the next.
   * 2. A joint alone is a chain of one.
   * 3. The other way round, and between two limbs, there is no chain.
   */
  test("a chain follows the joints that carry its end, across branches", (): void => {
    for (const body of TEST_BODIES) {
      const skeleton = body.skeleton();
      const root = skeleton.bones[0]!.bone;
      for (const limb of body.limbs) {
        const slots = limb.map(body.slot);
        const end = slots[slots.length - 1]!;
        const chain = listChainJoints(skeleton, root, end)!;
        assert.equal(chain[0]!.bone, root);
        assert.deepEqual(chain.slice(-slots.length).map((bone) => bone.bone), slots);
        chain.slice(1).forEach((bone, index) => assert.equal(bone.parent, chain[index]!.bone));
        assert.deepEqual(names([listChainJoints(skeleton, end, end)!]), [end]);
        if (end !== root) assert.equal(listChainJoints(skeleton, end, root), null);
      }
      const [first, last] = body.limbs.slice(-2).map((limb) => body.slot(limb[limb.length - 1]!));
      assert.equal(listChainJoints(skeleton, first!, last!), null);
    }
  });
});
