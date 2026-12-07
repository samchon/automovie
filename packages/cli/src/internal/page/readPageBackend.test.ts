import assert from "node:assert/strict";
import { test } from "node:test";

import { readPageBackend } from "./readPageBackend";

test("uses software by default and preserves the explicit drawing backend", () => {
  assert.equal(readPageBackend(undefined, "Capture"), "software");
  assert.equal(readPageBackend("software", "Render"), "software");
  assert.equal(readPageBackend("gpu", "Render"), "gpu");
});

test("rejects an unsupported backend with the owning command in the failure", () => {
  assert.throws(() => readPageBackend("auto", "Capture"), /Capture --backend "auto"/u);
  assert.throws(() => readPageBackend("", "Render"), /Render --backend ""/u);
});
