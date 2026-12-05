import { assert, test } from "../../../../test/src/support/unit";
import { createHighJumpArchetype } from "../internal/track-apparatus/createHighJumpArchetype";
import { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";

test("create delegates to createHighJumpArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeHighJump.create({ kind: "poleVault" }, 7),
    createHighJumpArchetype({ kind: "poleVault" }, 7),
  );
});
