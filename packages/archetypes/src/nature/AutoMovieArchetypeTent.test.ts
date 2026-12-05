import { assert, test } from "../../../../test/src/support/unit";
import { createTentArchetype } from "../internal/outdoor-structures/createTentArchetype";
import { AutoMovieArchetypeTent } from "./AutoMovieArchetypeTent";

test("create delegates to createTentArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeTent.create({ kind: "reliefFamily" }, 7),
    createTentArchetype({ kind: "reliefFamily" }, 7),
  );
});
