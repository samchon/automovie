import { assert, test } from "../../../../test/src/support/unit";
import { createTreeArchetype } from "../internal/vegetation-geometry/createTreeArchetype";
import { AutoMovieArchetypeTree } from "./AutoMovieArchetypeTree";

test("create delegates to createTreeArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeTree.create({ kind: "whiteOak" }, 7),
    createTreeArchetype({ kind: "whiteOak" }, 7),
  );
});
