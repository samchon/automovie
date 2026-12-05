import { assert, test } from "../../../../test/src/support/unit";
import { createFireRingArchetype } from "../internal/outdoor-structures/createFireRingArchetype";
import { AutoMovieArchetypeFireRing } from "./AutoMovieArchetypeFireRing";

test("create delegates to createFireRingArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeFireRing.create({ kind: "campground" }, 7),
    createFireRingArchetype({ kind: "campground" }, 7),
  );
});
