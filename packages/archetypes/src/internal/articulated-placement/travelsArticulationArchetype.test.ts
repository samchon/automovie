import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { travelsArticulationArchetype } from "./travelsArticulationArchetype";

test("keeps positive, negative and zero travel in authored order and drops absent ones", (): void => {
  assert.deepEqual([...travelsArticulationArchetype({ door: 30, lid: -5 })], [
    ["door", 30],
    ["lid", -5],
  ]);
  assert.deepEqual([...travelsArticulationArchetype({ door: undefined, lid: 0 })], [["lid", 0]]);
  assert.deepEqual([...travelsArticulationArchetype({})], []);
});
