
import assert from "node:assert/strict";
import { test } from "vitest";
import { drawingHasCut } from "./drawingHasCut";

void test("cuts every projection but an elevation", (): void => {
  assert.equal(drawingHasCut("elevation"), false);
  assert.equal(drawingHasCut("plan"), true);
  assert.equal(drawingHasCut("section"), true);
});
