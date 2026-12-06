import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWallOpeningBounds } from "./IWallOpeningBounds";
import { buildWallOverlaps } from "./buildWallOverlaps";

const box = (x: number, y: number, maxX: number, maxY: number): IWallOpeningBounds => ({ id: "opening", x, y, maxX, maxY });

describe("buildWallOverlaps", (): void => {
  test("reports two openings sharing interior area, either way round", (): void => {
    assert.equal(buildWallOverlaps(box(0, 0, 2, 2), box(1, 1, 3, 3)), true);
    assert.equal(buildWallOverlaps(box(1, 1, 3, 3), box(0, 0, 2, 2)), true);
    assert.equal(buildWallOverlaps(box(0, 0, 4, 4), box(1, 1, 2, 2)), true);
  });

  test("allows edge and corner contact and separation", (): void => {
    assert.equal(buildWallOverlaps(box(0, 0, 1, 1), box(1, 0, 2, 1)), false);
    assert.equal(buildWallOverlaps(box(0, 0, 1, 1), box(0, 1, 1, 2)), false);
    assert.equal(buildWallOverlaps(box(0, 0, 1, 1), box(1, 1, 2, 2)), false);
    assert.equal(buildWallOverlaps(box(0, 0, 1, 1), box(0, 3, 1, 4)), false);
  });
});
