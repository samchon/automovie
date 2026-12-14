import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingView } from "@automovie/interface";


import { drawingIncludedSpaces } from "./drawingIncludedSpaces";

const ENVIRONMENT = {
  spaces: [
    { id: "house", parent: null },
    { id: "upper", parent: "house" },
    { id: "bedroom", parent: "upper" },
    { id: "closet", parent: "bedroom" },
    { id: "garden", parent: null },
  ],
} as unknown as IAutoMovieBuiltEnvironment;
const view = (spaces: string[]): IAutoMovieDrawingView => ({ spaces }) as unknown as IAutoMovieDrawingView;

void test("includes each named space and all of its descendants", (): void => {
  assert.deepEqual(drawingIncludedSpaces(ENVIRONMENT, view(["upper", "garden"])), new Set(["upper", "garden", "bedroom", "closet"]));
});

void test("reads an empty space list as every space", (): void => {
  assert.equal(drawingIncludedSpaces(ENVIRONMENT, view([])), null);
});
