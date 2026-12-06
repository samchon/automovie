import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { partEquineFordBarReads } from "./partEquineFordBarReads";

const PLACED: IAutoMovieModelPart = {
  id: "trunk",
  name: "trunk",
  material: "skin",
  attachedBone: null,
  geometry: {
    type: "primitive",
    shape: { type: "capsule", radius: 0.3, height: 1 },
  },
  transform: {
    translation: { x: 0, y: 1.25, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

describe("partEquineFordBarReads", (): void => {
  test("finds the transformed part of an id", (): void => {
    assert.equal(partEquineFordBarReads({ parts: [PLACED] }, "trunk"), PLACED);
  });

  test("refuses a missing or untransformed part", (): void => {
    assert.throws(
      (): unknown => partEquineFordBarReads({ parts: [PLACED] }, "neck"),
      RangeError,
    );
    const loose: IAutoMovieModelPart = {
      id: PLACED.id,
      name: PLACED.name,
      material: PLACED.material,
      attachedBone: null,
      geometry: PLACED.geometry,
      transform: null,
    };
    assert.throws(
      (): unknown => partEquineFordBarReads({ parts: [loose] }, "trunk"),
      RangeError,
    );
  });
});
