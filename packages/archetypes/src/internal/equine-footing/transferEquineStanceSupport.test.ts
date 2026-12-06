import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_STANCE_MARGIN } from "./EQUINE_STANCE_MARGIN";

/** A body whose proxy centre of mass sits 1 m above the trunk origin. */
const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: [],
    rightFore: [],
    leftHind: [],
    rightHind: [],
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

/** Square hooves 0.5 m apart and 2 m long, centred under the centre. */
const SQUARE: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 1 },
    rightFore: { x: -0.25, y: 0, z: 1 },
    leftHind: { x: 0.25, y: 0, z: -1 },
    rightHind: { x: -0.25, y: 0, z: -1 },
  },
};

describe("transferEquineStanceSupport", (): void => {
  test("carries the centre the margin inside the diagonal it stood on, toward the remaining triangle's centroid", (): void => {
    // Lifting the left fore leaves the triangle (−0.25, 1), (0.25, −1),
    // (−0.25, −1), centroid (−1/12, −1/3). The centre stands on the diagonal
    // from the right fore to the left hind; the centroid lies |−1/3| / √4.25
    // inside it, so the centre moves the margin's share of that way.
    const inside: number = 1 / 3 / Math.sqrt(4.25);
    const share: number = EQUINE_STANCE_MARGIN / inside;
    const shift: IAutoMovieVector3 = transferEquineStanceSupport(
      BODY,
      SQUARE,
      "leftFore",
    );
    assert.ok(Math.abs(shift.x - (-1 / 12) * share) < 1e-15);
    assert.equal(shift.y, 0);
    assert.ok(Math.abs(shift.z - (-1 / 3) * share) < 1e-15);
  });

  test("leaves a centre already the margin inside the remaining triangle", (): void => {
    // Moved back, the centre stands well inside the left fore's triangle:
    // |2 · −0.0625 + 0.5 · −0.25| / √4.25 ≈ 0.121 m from the diagonal, 0.75 m
    // from the hinds' line and 0.1875 m from the right side.
    const shift: IAutoMovieVector3 = transferEquineStanceSupport(
      BODY,
      {
        ...SQUARE,
        trunk: { ...SQUARE.trunk, translation: { x: -0.0625, y: 0, z: -0.25 } },
      },
      "leftFore",
    );
    assert.ok(Math.abs(shift.x) < 1e-15);
    assert.equal(shift.y, 0);
    assert.ok(Math.abs(shift.z) < 1e-15);
  });

  test("mirrors the shift for the mirrored hoof", (): void => {
    const left: IAutoMovieVector3 = transferEquineStanceSupport(
      BODY,
      SQUARE,
      "leftHind",
    );
    const right: IAutoMovieVector3 = transferEquineStanceSupport(
      BODY,
      SQUARE,
      "rightHind",
    );
    assert.ok(Math.abs(left.x + right.x) < 1e-15);
    assert.ok(Math.abs(left.z - right.z) < 1e-15);
    // A hind lifted moves the weight forward and to the far side.
    assert.ok(left.x < 0 && left.z > 0);
  });
});
