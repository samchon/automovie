import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameMirror } from "./humanLimbFrameMirror";
import { humanLimbFrameNormal } from "./humanLimbFrameNormal";

const FRAME: IAutoMovieLoftSectionFrame = {
  origin: [10, 20, 30],
  u: [0.6, 0, 0.8],
  v: [0, 1, 0],
};

describe("humanLimbFrameMirror", () => {
  test("reflects the origin and u in the median plane z = 0 and reverses v's in-plane part", () => {
    assert.deepEqual(humanLimbFrameMirror(FRAME), {
      origin: [10, 20, -30],
      u: [0.6, 0, -0.8],
      v: [-0, -1, 0],
    });
  });

  test("reflects the section normal, so the mirrored side keeps its outward winding", () => {
    const n = humanLimbFrameNormal(FRAME);
    const mirrored = humanLimbFrameNormal(humanLimbFrameMirror(FRAME));
    assert.deepEqual(mirrored.map((value: number): number => value + 0), [n[0] + 0, n[1] + 0, -n[2] + 0]);
  });

  test("returns the original frame when applied twice", () => {
    assert.deepEqual(humanLimbFrameMirror(humanLimbFrameMirror(FRAME)), FRAME);
  });
});
