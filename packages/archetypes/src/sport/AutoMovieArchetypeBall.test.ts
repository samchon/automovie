import { assert, test } from "../../../../test/src/support/unit";
import { createBallArchetype } from "../internal/seeded-parameters/createBallArchetype";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

test("create delegates to createBallArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeBall.create({ kind: "basketball" }, 7),
    createBallArchetype({ kind: "basketball" }, 7),
  );
});
