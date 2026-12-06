import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { repath } from "./repath";

const finding: IAutoMovieConstraintViolation = {
  kind: "range",
  path: "$input.structure.length",
  expected: "trunk length must be within (0, Infinity]",
  value: 0,
  overshoot: 2,
  severity: "error",
};

test("copies a failure's violations under the binding's address", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  repath(out, "$input.domains[1]", {
    success: false,
    violations: [finding, { ...finding, path: "$input" }],
  });
  assert.deepEqual(out.items, [
    { ...finding, path: "$input.domains[1].structure.length" },
    { ...finding, path: "$input.domains[1]" },
  ]);
});

test("replaces only the leading root of each path", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  repath(out, "$x", {
    success: false,
    violations: [{ ...finding, path: "$input.a.$input" }],
  });
  assert.equal(out.items[0]!.path, "$x.a.$input");
});

test("carries nothing from a success, warnings included", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  repath(out, "$x", { success: true });
  repath(out, "$x", {
    success: true,
    warnings: [{ ...finding, severity: "warning" }],
  });
  assert.deepEqual(out.items, []);
});
