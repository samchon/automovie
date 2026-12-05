import { assert, test } from "../../../../test/src/support/unit";
import { createProjectileArchetype } from "../internal/seeded-parameters/createProjectileArchetype";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

test("create delegates to createProjectileArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeProjectile.create({ kind: "arrow" }, 7),
    createProjectileArchetype({ kind: "arrow" }, 7),
  );
});
