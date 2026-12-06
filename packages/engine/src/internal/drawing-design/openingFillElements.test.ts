import type { IAutoMovieBuiltOpening } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingFillElements } from "./openingFillElements";

void test("lists the fill of each unprofiled filled opening in order", (): void => {
  const openings = [
    { id: "a", fill: "door" },
    { id: "b", fill: null },
    { id: "c", fill: "arch-door", profile: { outline: [] } },
    { id: "d", fill: "window" },
  ] as unknown as IAutoMovieBuiltOpening[];
  assert.deepEqual(openingFillElements(openings), ["door", "window"]);
});
