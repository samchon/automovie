import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axialPartHeight } from "./axialPartHeight";

const part = (attachedBone: IAutoMovieModelPart["attachedBone"], transform: IAutoMovieTransform | null): IAutoMovieModelPart =>
  ({ id: "p", name: null, geometry: { type: "box" }, material: null, attachedBone, transform }) as unknown as IAutoMovieModelPart;
const moved = (x: number, y: number, rotation = { x: 0, y: 0, z: 0, w: 1 }): IAutoMovieTransform => ({
  translation: { x, y, z: 0 },
  rotation,
  scale: { x: 1, y: 1, z: 1 },
});
const HEIGHTS = new Map([["hips" as const, 1]]);

describe("axialPartHeight", (): void => {
  test("stands an unattached untransformed part at the origin", (): void => {
    assert.equal(axialPartHeight(part(null, null), HEIGHTS), 0);
  });

  test("adds a vertical offset to its bone's height", (): void => {
    assert.equal(axialPartHeight(part("hips", null), HEIGHTS), 1);
    assert.equal(axialPartHeight(part("hips", moved(0, 0.25)), HEIGHTS), 1.25);
  });

  test("reads no height off the axis or on an unknown bone", (): void => {
    assert.equal(axialPartHeight(part("hips", moved(0.1, 0.25)), HEIGHTS), null);
    assert.equal(axialPartHeight(part("head", null), HEIGHTS), null);
  });
});
