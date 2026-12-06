import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findHumanPerson } from "./findHumanPerson";

test("reads the declared performer at the subject's indexed slot", async () => {
  const { state } = await standingPerformanceState();
  assert.equal(findHumanPerson(state, "actor"), state.people[0]);
  assert.equal(findHumanPerson(state, "nobody"), undefined);
});
