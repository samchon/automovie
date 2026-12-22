import assert from "node:assert/strict";
import { test } from "vitest";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { norm } from "./norm";

test("reads the Euclidean norm without overflow at extreme scales", (): void => {
  assert.equal(norm(NUMBER, 3, 4), 5);
  assert.equal(norm(NUMBER, -3, 4), 5);
  // The unscaled square 2e600 overflows; the frozen gauge keeps sqrt(2) * 1e300.
  assert.ok(Math.abs(norm(NUMBER, 1e300, 1e300) / 1e300 - Math.SQRT2) < 1e-15);
  assert.ok(Math.abs(norm(NUMBER, 3e-300, 4e-300) / 1e-300 - 5) < 1e-14);
});
