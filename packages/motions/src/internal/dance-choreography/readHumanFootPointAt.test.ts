import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanFootPointAt } from "./readHumanFootPointAt";

const ANKLE: IAutoMovieVector3 = { x: 0.1, y: 0.08, z: -0.3 };

describe("readHumanFootPointAt", () => {
  test("translates a local socket by the ankle under the identity rotation", () => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = { ankle: ANKLE, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    assert.ok(vclose(readHumanFootPointAt({ x: 0, y: -0.08, z: 0.2 }, foot), { x: 0.1, y: 0, z: -0.1 }));
  });

  test("turns the socket about the ankle: a half turn about +Y reverses the toe", () => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = { ankle: ANKLE, rotation: { x: 0, y: 1, z: 0, w: 0 } };
    assert.ok(vclose(readHumanFootPointAt({ x: 0.02, y: -0.08, z: 0.2 }, foot), { x: 0.08, y: 0, z: -0.5 }));
  });

  test("puts the origin socket at the ankle under any rotation", () => {
    const half: number = Math.SQRT1_2;
    const foot: IAutoMovieMotionHumanFoot.IPlacement = { ankle: ANKLE, rotation: { x: half, y: 0, z: 0, w: half } };
    assert.ok(vclose(readHumanFootPointAt({ x: 0, y: 0, z: 0 }, foot), ANKLE));
  });
});
