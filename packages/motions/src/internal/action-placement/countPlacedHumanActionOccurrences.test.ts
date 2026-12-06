import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countPlacedHumanActionOccurrences } from "./countPlacedHumanActionOccurrences";

test("counts each placed action of a person by id from the placement index", async () => {
  const { state } = await standingPerformanceState();
  const person = state.people[0]!;
  // The fixture places two stands, each an action with the template's name.
  const id: string = person.segments[0]!.id;
  assert.equal(person.segments.filter((segment) => segment.id === id).length, 2);
  assert.equal(countPlacedHumanActionOccurrences(state, person, id), 2);
  assert.equal(countPlacedHumanActionOccurrences(state, person, "sit"), 0);
  assert.equal(
    countPlacedHumanActionOccurrences(state, { ...person }, id),
    0,
    "a person the state never placed has no occurrences",
  );
});
