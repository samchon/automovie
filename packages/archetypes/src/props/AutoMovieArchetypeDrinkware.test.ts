import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDrinkware as Drinkware } from "../index";

test("a cup refuses a fill ratio greater than one", (): void => {
  assert.throws(
    () => Drinkware.create({ kind: "cup", fill: 1.5 }),
    { name: "AutoMovieArchetypeRefusal", axis: "fill" },
  );
});
