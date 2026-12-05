import { assert, test } from "../../../../test/src/support/unit";
import { createStationeryArchetype } from "../internal/handheld-accessories/createStationeryArchetype";
import { AutoMovieArchetypeStationery } from "./AutoMovieArchetypeStationery";

test("create delegates to createStationeryArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeStationery.create({ kind: "clipboard" }, 7),
    createStationeryArchetype({ kind: "clipboard" }, 7),
  );
});
