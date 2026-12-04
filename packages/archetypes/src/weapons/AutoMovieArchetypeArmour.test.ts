import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeArmour as Armour } from "../index";

describe("Armour fit measurements", (): void => {
  test("refuse absent or nonpositive primary measurements on the affected field", (): void => {
    const invalid: ReadonlyArray<readonly [Armour.IParams, string]> = [
      [{ kind: "openHelmet", measure: { headRadius: 0 } }, "measure.headRadius"],
      [{ kind: "openHelmet", measure: { headRadius: -0.1 } }, "measure.headRadius"],
      [{ kind: "vambrace", measure: { forearmRadius: 0.05 } }, "measure.forearm"],
    ];
    for (const [params, axis] of invalid)
      assert.throws(() => Armour.create(params), { name: "AutoMovieArchetypeRefusal", axis });
  });

  test("ignore measurements unrelated to the selected piece", (): void => {
    const helmet: Armour.IAssemblyModel = Armour.create({
      kind: "openHelmet",
      measure: { headRadius: 0.1, shankRadius: 0 },
    });
    assert.equal(helmet.affordance("wear").kind, "socket");
  });
});
