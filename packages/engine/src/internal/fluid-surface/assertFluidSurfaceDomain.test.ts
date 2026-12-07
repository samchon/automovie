import assert from "node:assert/strict";
import { test } from "vitest";
import { assertFluidSurfaceDomain } from "./assertFluidSurfaceDomain";

test("admits a state of the same domain", () => {
  assert.doesNotThrow(() => assertFluidSurfaceDomain("pond", "pond"));
});

test("refuses a state of another domain, naming both", () => {
  assert.throws(() => assertFluidSurfaceDomain("pond", "lake"), {
    message: 'fluid domain "pond" cannot draw a surface from a state of "lake"',
  });
});
