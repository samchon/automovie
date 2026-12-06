import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { undeclaredSoftBodyState } from "./undeclaredSoftBodyState";

test("names the domain and the undeclared state", () => {
  const refusal: Error = undeclaredSoftBodyState({ id: "sail" }, "reefed");
  assert.ok(refusal instanceof Error);
  assert.equal(
    refusal.message,
    'soft body "sail" does not declare a named state "reefed"',
  );
});

test("spells a missing state as null", () => {
  assert.equal(
    undeclaredSoftBodyState({ id: "sail" }, null).message,
    'soft body "sail" does not declare a named state "null"',
  );
});
