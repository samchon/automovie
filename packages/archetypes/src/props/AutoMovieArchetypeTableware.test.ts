import { assert, test } from "../../../../test/src/support/unit";
import { createTablewareArchetype } from "../internal/tableware-geometry/createTablewareArchetype";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";

test("create delegates to createTablewareArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeTableware.create({ kind: "plate" }, 7),
    createTablewareArchetype({ kind: "plate" }, 7),
  );
});
