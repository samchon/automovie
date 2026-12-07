import assert from "node:assert/strict";
import { test } from "vitest";
import { createMicrowaveArchetype } from "./createMicrowaveArchetype";

test("keeps the door shut, as no source states its opening", (): void => {
  const microwave = createMicrowaveArchetype({}, 6);
  assert.doesNotThrow(() => microwave.articulate({ door: 0 }));
  assert.throws(() => microwave.articulate({ door: 30 }));
});
