import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeMotorcycle as Motorcycle } from "../index";

test("the PCX125 scooter seat puts both feet forward", (): void => {
  assert.equal(
    Motorcycle.create({ kind: "scooter", model: "pcx125" }, 31).affordance("seat").astride,
    false,
  );
});
