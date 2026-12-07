import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";


import { visibleOpenings } from "./visibleOpenings";

const ENVIRONMENT = {
  boundaries: [
    { id: "hall-wall", spaces: ["hall"] },
    { id: "party", spaces: ["kitchen", "store"] },
  ],
  openings: [
    { id: "front", boundary: "hall-wall" },
    { id: "hatch", boundary: "party" },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("keeps every opening when no space filter applies", (): void => {
  assert.equal(visibleOpenings(ENVIRONMENT, null), ENVIRONMENT.openings);
});

void test("keeps openings in boundaries that touch a drawn space", (): void => {
  assert.deepEqual(
    visibleOpenings(ENVIRONMENT, new Set(["store"])).map((opening): string => opening.id),
    ["hatch"],
  );
  assert.deepEqual(visibleOpenings(ENVIRONMENT, new Set(["attic"])), []);
});
