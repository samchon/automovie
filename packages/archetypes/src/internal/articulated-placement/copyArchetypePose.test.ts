import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeElevator } from "../../architecture/AutoMovieArchetypeElevator";
import { copyArchetypePose } from "./copyArchetypePose";

test("copies every part and contact frame, so posing the copy leaves the original's pose", (): void => {
  const car = AutoMovieArchetypeElevator.create(undefined, 7);
  const copy = copyArchetypePose(car);
  assert.deepEqual(copy.parts.map(({ transform }) => transform), car.parts.map(({ transform }) => transform));
  assert.deepEqual(copy.affordances.map(({ frame }) => frame), car.affordances.map(({ frame }) => frame));
  for (const [k, part] of copy.parts.entries()) {
    const original = car.parts[k];
    assert.ok(original);
    if (part.transform !== null) assert.notEqual(part.transform, original.transform, part.id);
  }
  for (const [k, contact] of copy.affordances.entries()) assert.notEqual(contact.frame, car.affordances[k]?.frame, contact.id);
});
