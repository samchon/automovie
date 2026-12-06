import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { unread } from "./unread";

test("names the failure, or the phase without a ray", (): void => {
  assert.equal(unread({ quarters: [], failure: "refused" }, 0.5).message, "View conic failed (refused) and has no radius at phase 0.5");
  assert.equal(unread({ quarters: [], failure: null }, 0.5).message, "View conic has no admitted ray at phase 0.5");
});
