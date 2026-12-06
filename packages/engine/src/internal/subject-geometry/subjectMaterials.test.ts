import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { subjectMaterials } from "./subjectMaterials";

const MODEL = {
  materials: [
    { id: "wood", name: "Oak", extra: 1 },
    { id: "brass", name: "Brass" },
    { id: "cloth", name: "Felt" },
  ],
} as unknown as IAutoMovieModel;

describe("subjectMaterials", () => {
  test("lists every material by id and name, sorted by id", () => {
    assert.deepEqual(subjectMaterials(MODEL), [
      { id: "brass", name: "Brass" },
      { id: "cloth", name: "Felt" },
      { id: "wood", name: "Oak" },
    ]);
  });

  test("keeps only a part's material", () => {
    assert.deepEqual(subjectMaterials(MODEL, { material: "cloth" } as IAutoMovieModelPart), [{ id: "cloth", name: "Felt" }]);
  });
});
