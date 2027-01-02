import assert from "node:assert/strict";
import { test } from "vitest";

import { readStaged } from "../test/readStaged";
import { stageCord } from "../test/stageCord";
import { momentAt } from "../test/trial/momentAt";

test("cord tension-rest loose simulation declarations are rejected as unsupported", (): void => {
  const staging = stageCord([momentAt("start", 0), momentAt("end", 1)]);
  const rejected = readStaged({
    ...staging,
    bodies: staging.bodies.map((body) => (body.id === "line" ? { ...body, simulates: ["cord"] } : body)),
  });
  assert.equal(rejected.success, false);
  if (!rejected.success) assert.ok(rejected.errors.some((e) => e.kind === "unsupported"));
});
