import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBag as Bag } from "../index";

test("the IATA suitcase accepts its 1.1 metre pull setting", (): void => {
  const suitcase = Bag.create({ kind: "suitcase", model: "iata", pull: "pull110" }, 31);
  assert.ok(Math.abs(suitcase.dimensions.pullHeight! - 1.1) <= 1e-12);
});
