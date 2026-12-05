import { assert, test } from "../../../../test/src/support/unit";
import { createBeerTapArchetype } from "../internal/plumbing-fixtures/createBeerTapArchetype";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";

test("create delegates to createBeerTapArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeBeerTap.create({}, 7),
    createBeerTapArchetype({}, 7),
  );
});
