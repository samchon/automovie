import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createMicrowaveArchetype } from "./createMicrowaveArchetype";

test("keeps the door shut, as no source states its opening", (): void => {
  const microwave = createMicrowaveArchetype({}, 6);
  assert.doesNotThrow(() => microwave.articulate({ door: 0 }));
  assert.throws(() => microwave.articulate({ door: 30 }));
});
