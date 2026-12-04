import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDoor as Door } from "../index";

test("door hardware choices retain the travel of the chosen leaf", (): void => {
  assert.equal(Door.create({ kind: "sliding", latchBackset: "2-3/4in" }, 31).affordance("slide").kind, "slider");
  assert.equal(Door.create({ kind: "hinged", hardware: "knob" }, 31).affordance("hinge").kind, "hinge");
});
