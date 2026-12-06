import type { IAutoMovieDrawingView } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { requireUniqueIds } from "./requireUniqueIds";

const VIEW = { id: "plan" } as IAutoMovieDrawingView;

void test("accepts distinct ids and refuses a repeated one by label", (): void => {
  requireUniqueIds(VIEW, "layer", [{ id: "a" }, { id: "b" }]);
  assert.throws(
    () => requireUniqueIds(VIEW, "layer", [{ id: "a" }, { id: "b" }, { id: "a" }]),
    /drawing view "plan" declares layer "a" more than once/,
  );
});
