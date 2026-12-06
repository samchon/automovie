import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { conformQuadrupedAttachments } from "./conformQuadrupedAttachments";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";

// Two level barrels along Z whose sections the limb plane x = 0.18 cuts in
// chords of 0.2 about different heights.
const TRUNK: IQuadrupedAttachmentsBarrel = {
  from: { x: 0, y: 1, z: -0.5 },
  to: { x: 0, y: 1, z: 0.5 },
  section: { halfWidth: 0.3, halfDepth: 0.25 },
};
const HINDQUARTERS: IQuadrupedAttachmentsBarrel = {
  ...TRUNK,
  from: { ...TRUNK.from, y: 0.95 },
  to: { ...TRUNK.to, y: 0.95 },
};

// A root 0.21 m above the trunk's axis once grounded, outside both chords.
const CHAIN: readonly IAutoMovieVector3[] = [
  { x: 0.18, y: 1, z: 0.3 },
  { x: 0.18, y: 0.6, z: 0.3 },
  { x: 0.18, y: 0.36, z: 0.48 },
  { x: 0.18, y: 0.06, z: 0.48 },
  { x: 0.18, y: -0.18, z: 0.66 },
];

describe("conformQuadrupedAttachments", (): void => {
  test("connects the fore limbs to the trunk and the hind limbs to the hindquarters", (): void => {
    const conformed = conformQuadrupedAttachments(
      { leftFore: CHAIN, rightFore: CHAIN, leftHind: CHAIN, rightHind: CHAIN },
      { trunk: TRUNK, hindquarters: HINDQUARTERS },
      0.05,
    );
    // Each root lands on its own parent's chord, 0.2 above that parent's axis.
    for (const [limb, y] of [["leftFore", 1.2], ["rightFore", 1.2], ["leftHind", 1.15], ["rightHind", 1.15]] as const) {
      const root: IAutoMovieVector3 | undefined = conformed[limb][0];
      assert.ok(root !== undefined && Math.abs(root.y - y) <= 1e-12 && Math.abs(root.z - 0.3) <= 1e-12, `${limb}: ${root?.y}`);
    }
  });
});
