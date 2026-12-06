import { standingPerformanceState } from "../../../../../test/src/features/internal/fixtures/standingPerformanceState";
import { assert, test } from "../../../../../test/src/support/unit";
import { findHumanPerson } from "./findHumanPerson";

test("reads the declared performer at the subject's indexed slot", async () => {
  const { state } = await standingPerformanceState();
  assert.equal(findHumanPerson(state, "actor"), state.people[0]);
  assert.equal(findHumanPerson(state, "nobody"), undefined);
});
