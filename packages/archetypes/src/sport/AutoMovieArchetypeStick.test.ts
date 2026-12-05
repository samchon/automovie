import { assert, test } from "../../../../test/src/support/unit";
import { createStickArchetype } from "../internal/sport-implements/createStickArchetype";
import { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

test("create delegates to createStickArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeStick.create({ kind: "iceHockey" }, 7),
    createStickArchetype({ kind: "iceHockey" }, 7),
  );
});
