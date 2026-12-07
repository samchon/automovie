import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { partEquineStanceArchetype } from "./partEquineStanceArchetype";

const TRUNK: IAutoMovieModelPart = {
  id: "trunk",
  name: null,
  material: null,
  attachedBone: null,
  geometry: {
    type: "primitive",
    shape: { type: "capsule", radius: 0.3, height: 1 },
  },
  transform: null,
};

describe("partEquineStanceArchetype", (): void => {
  test("finds the part of an id", (): void => {
    assert.equal(partEquineStanceArchetype([TRUNK], "trunk"), TRUNK);
  });

  test("refuses an id no part carries", (): void => {
    assert.throws(
      (): unknown => partEquineStanceArchetype([TRUNK], "neck"),
      /equine part neck is missing/,
    );
  });
});
