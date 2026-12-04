import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBookcase as Bookcase, AutoMovieArchetypeStorage as Storage } from "../index";

test("a saved bookcase recipe forwards the ID and seed to its producer", (): void => {
  const saved = Storage.create({ kind: "bookcase", id: "shelves" }, 31);
  const direct = Bookcase.create({ id: "shelves" }, 31);
  assert.equal(saved.id, "shelves");
  assert.equal(direct.id, "shelves");
  assert.equal(saved.dimensions.height, 2.02);
  assert.equal(direct.dimensions.height, 2.02);
  assert.equal(saved.dimensions.mass, direct.dimensions.mass);
  assert.notEqual(saved.dimensions.mass, 34);
  assert.deepEqual(saved.affordance("shelf1").frame.translation, direct.affordance("shelf1").frame.translation);
});
