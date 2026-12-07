import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { until } from "./until";

describe("until", () => {
  test("delegates distance and nearest strictly before the handback second and reports Infinity from end onward without querying nearest", () => {
    let calls: number = 0;
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const collider: IAutoMovieProjectileFirstContact.ICollider = {
      id: "palm",
      nearest: (): IAutoMovieProjectileFirstContact.INearest => {
        calls += 1;
        return {
          distance: 0.25,
          point: { x: 0.1, y: 1.0, z: 0.2 },
          normal: { x: 0, y: 0, z: 1 },
        };
      },
    };

    const clipped: IAutoMovieProjectileFirstContact.ICollider = until(
      collider,
      1.0,
    );
    assert.equal(clipped.distance!(zero, zero, 0.5), 0.25);
    assert.equal(clipped.nearest(zero, zero, 0.99).distance, 0.25);
    assert.equal(calls, 2);

    assert.equal(clipped.distance!(zero, zero, 1.0), Infinity);
    assert.equal(clipped.nearest(zero, zero, 1.5).distance, Infinity);
    assert.equal(calls, 2);
  });
});
