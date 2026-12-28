import type { IAutoMovieModelSubstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { COMMON_MATERIALS } from "./COMMON_MATERIALS";
import { namedSubstances } from "./namedSubstances";

test("a named material has its own record first, then the common one, and an unknown name has none", (): void => {
  const steel: IAutoMovieModelSubstance = { id: "steel", density: { value: 1, source: "test" } };
  assert.deepEqual(
    namedSubstances(["steel", "wood", "steel", "nowhere", "toString", ""], { steel }),
    { steel, wood: COMMON_MATERIALS["wood"] },
  );
  assert.deepEqual(namedSubstances(["steel"]), { steel: COMMON_MATERIALS["steel"] });
});
