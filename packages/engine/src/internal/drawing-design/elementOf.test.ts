import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltElement, IAutoMovieDrawingDesignIndex } from "@automovie/interface";


import { elementOf } from "./elementOf";

void test("finds the indexed element with the id, or nothing", (): void => {
  const wall = { id: "wall" } as IAutoMovieBuiltElement;
  const design = { elements: [{ id: "slab" } as IAutoMovieBuiltElement, wall] } as unknown as IAutoMovieDrawingDesignIndex;
  assert.equal(elementOf(design, "wall"), wall);
  assert.equal(elementOf(design, "roof"), undefined);
});
