import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBin as Bin } from "../index";

test("the 240 litre wheelie bin retains its bar handle", (): void => {
  assert.equal(Bin.create({ kind: "wheelieBin", model: "240L" }, 31).affordance("handle").kind, "bar");
});
