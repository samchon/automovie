import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindQuadrupedAttachments } from "./bindQuadrupedAttachments";
import type { IQuadrupedAttachmentsAttachment } from "./IQuadrupedAttachmentsAttachment";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";

const HALF: number = Math.SQRT1_2;

/** A level trunk along Z. */
const TRUNK: IQuadrupedAttachmentsParent = {
  from: { x: 0, y: 1, z: -0.5 },
  to: { x: 0, y: 1, z: 0.5 },
  section: { halfWidth: 0.3, halfDepth: 0.25 },
  frame: {
    translation: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

/** Hindquarters turned +90 degrees about X, so their own Z axis runs down. */
const HINDQUARTERS: IQuadrupedAttachmentsParent = {
  from: { x: 0, y: 1.2, z: -0.8 },
  to: { x: 0, y: 0.8, z: -0.8 },
  section: { halfWidth: 0.2, halfDepth: 0.15 },
  frame: {
    translation: { x: 0, y: 1, z: -0.8 },
    rotation: { x: HALF, y: 0, z: 0, w: HALF },
    scale: { x: 1, y: 1, z: 1 },
  },
};

// Dyadic offsets keep the trunk's subtraction exact.
const FORE: IAutoMovieVector3 = { x: 0.25, y: 1.125, z: 0.375 };

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) <= 1e-12;
}

describe("bindQuadrupedAttachments", (): void => {
  test("snapshots the point in its parent's frame", (): void => {
    assert.deepEqual(bindQuadrupedAttachments("trunk", FORE, TRUNK), {
      parent: "trunk",
      point: FORE,
      parentLocal: { x: 0.25, y: 0.125, z: 0.375 },
    });
    // Turning (0.1, 0.1, 0.05) back by -90 degrees about X gives (0.1, 0.05, -0.1).
    const hind: IQuadrupedAttachmentsAttachment = bindQuadrupedAttachments("hindquarters", { x: 0.1, y: 1.1, z: -0.75 }, HINDQUARTERS);
    assert.ok(near(hind.parentLocal, { x: 0.1, y: 0.05, z: -0.1 }));
  });

  test("copies the point rather than keeping the caller's", (): void => {
    const fore: IAutoMovieVector3 = { ...FORE };
    const bound: IQuadrupedAttachmentsAttachment = bindQuadrupedAttachments("trunk", fore, TRUNK);
    fore.x = 9;
    assert.equal(bound.point.x, 0.25);
  });

  test("admits a point on the surface and refuses one beyond it", (): void => {
    assert.deepEqual(bindQuadrupedAttachments("trunk", { x: 0.3, y: 1, z: 0 }, TRUNK).parentLocal, { x: 0.3, y: 0, z: 0 });
    assert.throws(
      () => bindQuadrupedAttachments("trunk", { x: 0.3 * (1 + 1e-12), y: 1, z: 0 }, TRUNK),
      /trunk does not contain its limb attachment/,
    );
    assert.throws(
      () => bindQuadrupedAttachments("hindquarters", { x: 0.25, y: 1, z: -0.8 }, HINDQUARTERS),
      /hindquarters does not contain its limb attachment/,
    );
  });

  test("refuses a limb with no attachment point", (): void => {
    assert.throws(() => bindQuadrupedAttachments("hindquarters", undefined, HINDQUARTERS), /Missing actual hindquarters limb attachment/);
  });
});
