import type { IAutoMovieOpeningProfile } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingArea } from "./openingArea";

void test("measures a straight-edged outline's area either winding", (): void => {
  const outline = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  assert.equal(openingArea({ outline } as IAutoMovieOpeningProfile), 4);
  assert.equal(openingArea({ outline: [...outline].reverse() } as IAutoMovieOpeningProfile), 4);
});
