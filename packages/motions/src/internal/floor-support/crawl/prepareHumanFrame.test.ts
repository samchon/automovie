import type { IAutoMovieMotionHumanFrame, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFrame } from "./prepareHumanFrame";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12;
}

describe("prepareHumanFrame", () => {
  const frame: IAutoMovieMotionHumanFrame = { origin: { x: 1, y: 0.5, z: -2 }, yaw: 90 };

  test("turns the frame's forward to the heading and left a quarter turn from it, about the origin", () => {
    const prepared = prepareHumanFrame(frame);
    assert.ok(near(prepared.point({ x: 0, y: 0, z: 1 }), { x: 2, y: 0.5, z: -2 }));
    assert.ok(near(prepared.point({ x: 1, y: 0, z: 0 }), { x: 1, y: 0.5, z: -3 }));
    assert.ok(near(prepared.point({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 }), { x: 1, y: 0, z: 0 }));
    assert.ok(near(prepared.direction({ x: 0, y: 2, z: 1 }), { x: 1, y: 2, z: 0 }));
  });

  test("reads a world point back into the frame", () => {
    const prepared = prepareHumanFrame({ origin: { x: -0.3, y: 0.1, z: 0.8 }, yaw: -37 });
    for (const local of [{ x: 0, y: 0, z: 0 }, { x: 0.2, y: -0.1, z: 1.5 }, { x: -3, y: 2, z: 0.4 }])
      assert.ok(near(prepared.local(prepared.point(local)), local));
  });

  test("keeps the frame it was prepared with when the source changes later", () => {
    const source: IAutoMovieMotionHumanFrame = { origin: { x: 1, y: 0.5, z: -2 }, yaw: 90 };
    const prepared = prepareHumanFrame(source);
    source.origin.x = 50;
    source.yaw = 0;
    assert.ok(near(prepared.point({ x: 0, y: 0, z: 1 }), { x: 2, y: 0.5, z: -2 }));
  });
});
