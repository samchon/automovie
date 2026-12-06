import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormIndex } from "./preparePhysicalDisturbanceFormIndex";

describe("preparePhysicalDisturbanceFormIndex", () => {
  const form = (start: number): AutoMovieEnginePhysicalDisturbanceForm.IForm => ({
    kind: "exp",
    start,
    q: { x: 0, z: 0 },
    r: { x: 0, z: 0 },
  });
  const index = preparePhysicalDisturbanceFormIndex([form(0), form(0.5), form(1.25)]);

  test("finds the last piece that has started, a boundary opening the next", () => {
    assert.equal(index(0), 0);
    assert.equal(index(0.49), 0);
    assert.equal(index(0.5), 1);
    assert.equal(index(1.3), 2);
    assert.equal(index(99), 2);
  });

  test("reads the first piece before every start", () => {
    assert.equal(index(-1), 0);
  });
});
