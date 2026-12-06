import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jumpPathUnwrap } from "./jumpPathUnwrap";

test("chooses the short turn across north", () => {
  assert.equal(jumpPathUnwrap(-170, 170), 190);
  assert.equal(jumpPathUnwrap(170, -170), -190);
});
