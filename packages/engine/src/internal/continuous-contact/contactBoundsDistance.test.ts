import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactBoundsDistance } from "./contactBoundsDistance";

function box(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): IAutoMovieResolveContactEvents.IBounds {
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

describe("contactBoundsDistance", () => {
  test("returns zero for overlapping and boundary-touching boxes", () => {
    const unit = box(0, 0, 0, 1, 1, 1);
    assert.equal(contactBoundsDistance(unit, box(0.5, 0.5, 0.5, 2, 2, 2)), 0);
    assert.equal(contactBoundsDistance(unit, box(1, 0, 0, 2, 1, 1)), 0);
    assert.equal(contactBoundsDistance(unit, box(1, 1, 1, 2, 2, 2)), 0);
  });

  test("returns the exact Euclidean separation symmetrically across axes", () => {
    const a = box(0, 0, 0, 1, 1, 1);
    const b = box(4, 5, 13, 5, 6, 14);
    assert.equal(contactBoundsDistance(a, b), 13);
    assert.equal(contactBoundsDistance(b, a), 13);
    assert.equal(contactBoundsDistance(a, box(-4, 0, 0, -2, 1, 1)), 2);
  });
});
