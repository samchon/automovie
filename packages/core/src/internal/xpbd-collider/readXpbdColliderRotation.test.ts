import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { readXpbdColliderRotation } from "./readXpbdColliderRotation";

describe("readXpbdColliderRotation", () => {
  test("composes the body orientation with the shape's own rotation", () => {
    const quarter = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const body = { orientation: quarter } as unknown as AutoMovieCoreXpbdBody;
    const shape = { transform: { position: { x: 0, y: 0, z: 0 }, rotation: quarter } } as unknown as IAutoMoviePhysicalShape;
    const rotation = readXpbdColliderRotation(body, shape);
    assert.ok(Math.abs(rotation.z - 1) < 1e-12 && Math.abs(rotation.w) < 1e-12);
  });
});
