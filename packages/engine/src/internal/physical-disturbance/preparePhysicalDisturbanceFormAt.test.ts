import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormAt } from "./preparePhysicalDisturbanceFormAt";

describe("preparePhysicalDisturbanceFormAt", () => {
  const form = (start: number): AutoMovieEnginePhysicalDisturbanceForm.IForm => ({
    kind: "exp",
    start,
    q: { x: start, z: 0 },
    r: { x: 0, z: 0 },
  });
  const reference: AutoMovieEnginePhysicalDisturbanceForm.IReference = [form(0), form(0.5)];
  const at = preparePhysicalDisturbanceFormAt(reference);

  test("reads the piece in force at a time", () => {
    assert.equal(at(-0.2), reference[0]);
    assert.equal(at(0.3), reference[0]);
    assert.equal(at(0.5), reference[1]);
    assert.equal(at(4), reference[1]);
  });
});
