import type { IAutoMovieOpeningProfile } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingExtent } from "./openingExtent";

void test("measures the width and height of a straight-edged opening", (): void => {
  const profile = {
    outline: [
      { x: 1, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 3 },
      { x: 1, y: 3 },
    ],
  } as IAutoMovieOpeningProfile;
  assert.deepEqual(openingExtent(profile), { width: 2, height: 3 });
});
