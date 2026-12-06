import type { IAutoMovieModelPart, IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareLowest } from "./prepareLowest";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A drawn part at the model origin. */
const PART: IAutoMovieModelPart = {
  id: "ball",
  name: null,
  geometry: { type: "primitive", shape: { type: "sphere", radius: 0.5 } },
  material: null,
  attachedBone: null,
  transform: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
};

/** A 0.5 m sphere 1 m above the part's rest frame. */
const SHAPE: IAutoMoviePhysicalShape = {
  id: "ball",
  material: "rubber",
  kind: "sphere",
  radius: 0.5,
  transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
};

const REST: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };

describe("prepareLowest", () => {
  test("reads nothing for a solid with no drawn part or no carried part", () => {
    assert.equal(prepareLowest(undefined, SHAPE, REST)(REST), null);
    assert.equal(prepareLowest({ ...PART, transform: null }, SHAPE, REST)(REST), null);
  });

  test("carries the solid with its part and reads the bottom under its centre", () => {
    const lowest = prepareLowest(PART, SHAPE, REST);
    const moved: IAutoMovieRigidTransform = { position: { x: 2, y: 0, z: 3 }, rotation: IDENTITY };
    // The centre is at (2, 1, 3); the bottom is one radius below it.
    assert.deepEqual(lowest(moved), { x: 2, y: 0.5, z: 3 });
  });

  test("turns the solid's offset with the part", () => {
    const lowest = prepareLowest(PART, SHAPE, REST);
    // Half a turn about +X puts the centre 1 m below the part's origin.
    const flipped: IAutoMovieRigidTransform = { position: { x: 2, y: 0, z: 3 }, rotation: { x: 1, y: 0, z: 0, w: 0 } };
    const bottom = lowest(flipped)!;
    assert.ok(Math.abs(bottom.x - 2) <= 1e-12 && Math.abs(bottom.y + 1.5) <= 1e-12 && Math.abs(bottom.z - 3) <= 1e-12);
  });
});
