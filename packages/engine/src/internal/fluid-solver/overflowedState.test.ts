import { assert, test } from "../../../../../test/src/support/unit";
import { overflowedState } from "./overflowedState";

test("names the domain and the first step that overflowed", () => {
  const error: Error = overflowedState("pond", 7);
  assert.ok(error instanceof Error);
  assert.equal(error.message, 'fluid domain "pond" overflowed binary64 at step 7');
});
