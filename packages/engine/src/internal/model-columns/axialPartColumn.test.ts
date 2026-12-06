import type {
  AutoMovieHumanoidBone,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axialPartColumn } from "./axialPartColumn";
import { axialPartHeight } from "./axialPartHeight";
import { modelColumns } from "./modelColumns";

const HEIGHTS: ReadonlyMap<AutoMovieHumanoidBone, number> = new Map([["hips", 1]]);

function part(
  attachedBone: AutoMovieHumanoidBone | null,
  transform: IAutoMovieTransform | null,
): IAutoMovieModelPart {
  return {
    id: "p",
    name: null,
    material: null,
    geometry: { type: "primitive", shape: { type: "box", width: 2, height: 2, depth: 2 } },
    attachedBone,
    transform,
  };
}

function moved(
  translation: IAutoMovieTransform["translation"],
  scale: IAutoMovieTransform["scale"] = { x: 1, y: 1, z: 1 },
): IAutoMovieTransform {
  return { translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale };
}

describe("axialPartHeight", (): void => {
  test("rides the origin or its bone, then its own vertical move", (): void => {
    assert.equal(axialPartHeight(part(null, null), HEIGHTS), 0);
    assert.equal(axialPartHeight(part("hips", null), HEIGHTS), 1);
    assert.equal(axialPartHeight(part("hips", moved({ x: 0, y: 0.25, z: 0 })), HEIGHTS), 1.25);
  });

  test("an off-axis bone or move places nothing", (): void => {
    assert.equal(axialPartHeight(part("head", null), HEIGHTS), null);
    assert.equal(axialPartHeight(part("hips", moved({ x: 0.1, y: 0, z: 0 })), HEIGHTS), null);
  });
});

describe("axialPartColumn", (): void => {
  test("each horizontal reach scales by its own factor and the narrower bounds the disc", (): void => {
    // Box half extents 1; scale (2, 3, -0.5) gives reaches 2 and 0.5 and a
    // half height of 3 about the hips at 1.
    assert.deepEqual(
      axialPartColumn(part("hips", moved({ x: 0, y: 0, z: 0 }, { x: 2, y: 3, z: -0.5 })), HEIGHTS),
      { radius: 0.5, bottom: -2, top: 4 },
    );
  });

  test("a scale that erases a dimension, or an unplaced part, fills no column", (): void => {
    assert.equal(
      axialPartColumn(part(null, moved({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 1 })), HEIGHTS),
      null,
    );
    assert.equal(axialPartColumn(part("head", null), HEIGHTS), null);
  });
});

describe("modelColumns", (): void => {
  test("keeps the column of each measurable part in part order", (): void => {
    assert.deepEqual(
      modelColumns({
        skeleton: null,
        parts: [part(null, null), part(null, moved({ x: 1, y: 0, z: 0 })), part(null, moved({ x: 0, y: 2, z: 0 }))],
      }),
      [
        { radius: 1, bottom: -1, top: 1 },
        { radius: 1, bottom: 1, top: 3 },
      ],
    );
  });
});
