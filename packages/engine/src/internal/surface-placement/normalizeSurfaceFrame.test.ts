import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSurfaceFrame, IAutoMovieSweepFrame } from "@automovie/interface";
import { normalizeSurfaceFrame } from "./normalizeSurfaceFrame";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("normalizeSurfaceFrame", () => {
  test("builds the right-handed frame whose x is the forward direction made tangent", () => {
    const frame: IAutoMovieSweepFrame = normalizeSurfaceFrame({ origin: v(1, 2, 3), normal: v(0, 0, 5), forward: v(2, 0, 7) } as IAutoMovieSurfaceFrame);
    assert.deepEqual(frame, { origin: v(1, 2, 3), x: v(1, 0, 0), y: v(0, 1, 0), normal: v(0, 0, 1) });
  });

  test("copies the origin and refuses a forward direction along the normal", () => {
    const origin = v(0, 0, 0);
    const frame: IAutoMovieSweepFrame = normalizeSurfaceFrame({ origin, normal: v(0, 1, 0), forward: v(0, 0, 1) } as IAutoMovieSurfaceFrame);
    assert.notEqual(frame.origin, origin);
    assert.deepEqual([frame.x, frame.y], [v(0, 0, 1), v(1, 0, 0)]);
    assert.throws(() => normalizeSurfaceFrame({ origin, normal: v(0, 0, 1), forward: v(0, 0, -2) } as IAutoMovieSurfaceFrame), /nonzero independent/);
  });
});
