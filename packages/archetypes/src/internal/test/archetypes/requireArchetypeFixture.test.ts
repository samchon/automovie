import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

test("reports every failed axis in order even when a partial value exists", (): void => {
  const value = { parts: ["frame"] };
  const errors: IAutoMovieArchetypeError[] = ["span", "radius"].map(
    (axis: string): IAutoMovieArchetypeError => ({
      domain: "archetype", kind: "parameter", severity: "error",
      archetype: "wheel", axis, path: "wheel." + axis, value: 0,
      expected: "positive", reason: axis + " is zero",
      fix: "Choose a positive length.", feasible: null,
    }),
  );
  const warnings: IAutoMovieArchetypeError[] = [
    { ...errors[0]!, severity: "warning", reason: "narrow wheel" },
  ];
  assert.throws(
    () => requireArchetypeFixture({ success: false, value, errors, warnings }),
    (error: unknown): boolean => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, "wheel.span: span is zero\nwheel.radius: radius is zero");
      assert.equal(error.cause, errors);
      return true;
    },
  );
  assert.equal(requireArchetypeFixture({ success: true, value, warnings }), value);
});
