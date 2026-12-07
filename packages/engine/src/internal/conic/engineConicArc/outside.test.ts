import assert from "node:assert/strict";
import { test } from "vitest";
import { outside } from "./outside";

test("names the refused phase and the quarter", (): void => {
  assert.equal(outside(2.5).message, "Conic arc phase 2.5 lies outside its quarter [0, pi/2]");
});
