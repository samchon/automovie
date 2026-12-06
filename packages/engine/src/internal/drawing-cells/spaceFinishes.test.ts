import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { spaceFinishes } from "./spaceFinishes";

const DESIGN = {
  elements: [
    { id: "wall", model: "plaster" },
    { id: "glass", model: "pane" },
    { id: "void", model: null },
  ],
  models: [
    { id: "plaster", parts: [{ material: "white" }, { material: null }] },
    { id: "pane", parts: [{ material: "glass" }] },
  ],
} as unknown as IAutoMovieDrawingDesignIndex;

void test("agrees a space's finish where every bounding material matches, and null where they differ", (): void => {
  const environment = {
    boundaries: [
      { elements: ["wall", "void"], spaces: ["a", "b"] },
      { elements: ["glass"], spaces: ["b"] },
    ],
  } as unknown as IAutoMovieBuiltEnvironment;
  assert.deepEqual(
    spaceFinishes(environment, DESIGN),
    new Map<string, string | null>([
      ["a", "white"],
      ["b", null],
    ]),
  );
});

void test("names no finish for a space bounded only by modelless elements", (): void => {
  const environment = { boundaries: [{ elements: ["void"], spaces: ["a"] }] } as unknown as IAutoMovieBuiltEnvironment;
  assert.equal(spaceFinishes(environment, DESIGN).size, 0);
});
