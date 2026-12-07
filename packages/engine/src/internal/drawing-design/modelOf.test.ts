import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieDrawingDesignIndex, IAutoMovieModel } from "@automovie/interface";


import { modelOf } from "./modelOf";

void test("finds the first indexed model with the id, or nothing", (): void => {
  const door = { id: "door" } as IAutoMovieModel;
  const design = { models: [door, { id: "door" } as IAutoMovieModel] } as unknown as IAutoMovieDrawingDesignIndex;
  assert.equal(modelOf(design, "door"), door);
  assert.equal(modelOf(design, "window"), undefined);
});
