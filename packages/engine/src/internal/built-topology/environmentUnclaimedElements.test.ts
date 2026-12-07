import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";


import { environmentUnclaimedElements } from "./environmentUnclaimedElements";

void test("names root elements no space claims, qualified by the environment", (): void => {
  const environment = {
    id: "house",
    elements: [
      { id: "slab", space: null, parent: null },
      { id: "sofa", space: "hall", parent: null },
      { id: "rebar", space: null, parent: "slab" },
      { id: "roof", space: null, parent: null },
    ],
  } as unknown as IAutoMovieBuiltEnvironment;
  assert.deepEqual(environmentUnclaimedElements(environment), ["house/slab", "house/roof"]);
});
