import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { basis } from "./basis";

test("basis names a source by its citation, its formula or what it lacks", () => {
  assert.equal(basis({ type: "cited", citation: "Winter 2009" }), "Winter 2009");
  assert.equal(basis({ type: "derived", formula: "0.41 stature", from: [] }), "0.41 stature");
  assert.equal(basis({ type: "provisional", missing: "a study" }), "provisional (a study)");
});
