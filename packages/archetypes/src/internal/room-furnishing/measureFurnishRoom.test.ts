import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieModel } from "@automovie/interface";

import { measureFurnishRoom } from "./measureFurnishRoom";

test("refuses a model with no vertex to measure, naming it", (): void => {
  const empty: IAutoMovieModel = {
    id: "ghost",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
  assert.throws(() => measureFurnishRoom(empty), /^Error: ghost has no measurable furniture geometry$/);
});
