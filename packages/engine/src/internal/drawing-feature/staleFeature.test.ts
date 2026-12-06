import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { staleFeature } from "./staleFeature";

void test("reports a stale feature with its reason and current count", (): void => {
  assert.deepEqual(staleFeature("element \"door\" is missing"), {
    status: "stale",
    point: null,
    direction: null,
    count: 0,
    reason: "element \"door\" is missing",
  });
  assert.equal(staleFeature("vertex count changed", 7).count, 7);
});
