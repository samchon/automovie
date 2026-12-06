import type { IAutoMovieOpeningProfile } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingHasArc } from "./openingHasArc";

void test("finds an arc only in a bulge above the straightness tolerance", (): void => {
  assert.equal(openingHasArc({} as IAutoMovieOpeningProfile), false);
  assert.equal(openingHasArc({ bulges: [0, 1e-12, -1e-12] } as IAutoMovieOpeningProfile), false);
  assert.equal(openingHasArc({ bulges: [0, -0.5] } as IAutoMovieOpeningProfile), true);
});
