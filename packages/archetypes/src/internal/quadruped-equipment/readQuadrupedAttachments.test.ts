import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";
import { readQuadrupedAttachments } from "./readQuadrupedAttachments";

/** A level barrel along Z about a height, framed at its centre. */
function barrel(y: number): IQuadrupedAttachmentsParent {
  return {
    from: { x: 0, y, z: -0.5 },
    to: { x: 0, y, z: 0.5 },
    section: { halfWidth: 0.3, halfDepth: 0.25 },
    frame: { translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

describe("readQuadrupedAttachments", (): void => {
  test("binds each fore root to the trunk and each hind root to the hindquarters", (): void => {
    const root = { x: 0.25, y: 1.125, z: 0.375 };
    const read = readQuadrupedAttachments(
      { leftFore: [root], rightFore: [root], leftHind: [root], rightHind: [root] },
      { trunk: barrel(1), hindquarters: barrel(1.0625) },
    );
    for (const limb of ["leftFore", "rightFore"] as const)
      assert.deepEqual([read[limb].parent, read[limb].parentLocal.y], ["trunk", 0.125], limb);
    for (const limb of ["leftHind", "rightHind"] as const)
      assert.deepEqual([read[limb].parent, read[limb].parentLocal.y], ["hindquarters", 0.0625], limb);
  });

  test("refuses a limb with no attachment point", (): void => {
    const root = { x: 0.25, y: 1.125, z: 0.375 };
    assert.throws(
      () => readQuadrupedAttachments({ leftFore: [root], rightFore: [root], leftHind: [], rightHind: [root] }, { trunk: barrel(1), hindquarters: barrel(1) }),
      /Missing actual hindquarters limb attachment/,
    );
  });
});
