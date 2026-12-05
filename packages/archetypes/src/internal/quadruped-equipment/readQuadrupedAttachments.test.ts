import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IQuadrupedAttachmentsAttachment } from "./IQuadrupedAttachmentsAttachment";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";
import { readQuadrupedAttachments } from "./readQuadrupedAttachments";

const HALF: number = Math.SQRT1_2;

// A level trunk along Z, and hindquarters turned +90 degrees about X so their
// own Z axis runs down.
const PARENTS: Record<"trunk" | "hindquarters", IQuadrupedAttachmentsParent> = {
  trunk: {
    from: { x: 0, y: 1, z: -0.5 },
    to: { x: 0, y: 1, z: 0.5 },
    section: { halfWidth: 0.3, halfDepth: 0.25 },
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  hindquarters: {
    from: { x: 0, y: 1.2, z: -0.8 },
    to: { x: 0, y: 0.8, z: -0.8 },
    section: { halfWidth: 0.2, halfDepth: 0.15 },
    frame: {
      translation: { x: 0, y: 1, z: -0.8 },
      rotation: { x: HALF, y: 0, z: 0, w: HALF },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
};

// Dyadic offsets keep the trunk's subtraction exact.
const FORE: IAutoMovieVector3 = { x: 0.25, y: 1.125, z: 0.375 };
const HIND: IAutoMovieVector3 = { x: 0.1, y: 1.1, z: -0.75 };

function limbs(fore: IAutoMovieVector3, hind: IAutoMovieVector3) {
  return {
    leftFore: [fore],
    rightFore: [{ ...fore, x: -fore.x }],
    leftHind: [hind],
    rightHind: [{ ...hind, x: -hind.x }],
  };
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) <= 1e-12;
}

describe("readQuadrupedAttachments", (): void => {
  test("binds the fore limbs to the trunk and the hind limbs to the hindquarters in each parent's frame", (): void => {
    const read = readQuadrupedAttachments(limbs(FORE, HIND), PARENTS);
    assert.deepEqual(read.leftFore, {
      parent: "trunk",
      point: FORE,
      parentLocal: { x: 0.25, y: 0.125, z: 0.375 },
    });
    assert.equal(read.rightFore.parent, "trunk");
    const hind: IQuadrupedAttachmentsAttachment = read.leftHind;
    assert.equal(hind.parent, "hindquarters");
    // Turning (0.1, 0.05, -0.1) by +90 degrees about X gives the offset
    // (0.1, 0.1, 0.05) from the hindquarters' centre.
    assert.ok(near(hind.parentLocal, { x: 0.1, y: 0.05, z: -0.1 }));
    assert.equal(read.rightHind.parent, "hindquarters");
  });

  test("copies each point rather than keeping the caller's", (): void => {
    const fore: IAutoMovieVector3 = { ...FORE };
    const read = readQuadrupedAttachments(limbs(fore, HIND), PARENTS);
    fore.x = 9;
    assert.equal(read.leftFore.point.x, 0.25);
  });

  test("admits a point on the surface and refuses one beyond it", (): void => {
    const surface = readQuadrupedAttachments(limbs({ x: 0.3, y: 1, z: 0 }, HIND), PARENTS);
    assert.deepEqual(surface.leftFore.parentLocal, { x: 0.3, y: 0, z: 0 });
    assert.throws(
      () => readQuadrupedAttachments(limbs({ x: 0.3 * (1 + 1e-12), y: 1, z: 0 }, HIND), PARENTS),
      /trunk does not contain its limb attachment/,
    );
    assert.throws(
      () => readQuadrupedAttachments(limbs(FORE, { x: 0.25, y: 1, z: -0.8 }), PARENTS),
      /hindquarters does not contain its limb attachment/,
    );
  });

  test("refuses a limb with no attachment point", (): void => {
    assert.throws(
      () => readQuadrupedAttachments({ ...limbs(FORE, HIND), leftHind: [] }, PARENTS),
      /Missing actual hindquarters limb attachment/,
    );
  });
});
