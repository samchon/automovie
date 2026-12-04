import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeControl as Control } from "../index";

test("the 80 millimetre lever carries its grip on a turning shaft", (): void => {
  const lever = Control.create({ kind: "lever", lever: "80" }, 31);
  assert.equal(lever.affordance("shaft").kind, "knob");
  assert.equal(lever.affordance("knob").rides, "shaft");
});
