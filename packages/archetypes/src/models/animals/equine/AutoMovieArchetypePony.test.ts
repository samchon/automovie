import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

describe("AutoMovieArchetypePony profile", (): void => {
  test("builds a breed profile carrying its read figures and the shared small-pony bone fractions", (): void => {
    const figures = AutoMovieArchetypePony.MEASURES.shetland;
    const profile = AutoMovieArchetypePony.profile("shetland", figures);
    assert.equal(profile.archetype, AutoMovieArchetypePony.ARCHETYPE);
    assert.equal(profile.names.saddle, "saddle pony");
    assert.deepEqual(profile.figures, figures);
    assert.ok(profile.body.lengths.fore !== undefined);
    const another = AutoMovieArchetypePony.profile(
      "connemara",
      AutoMovieArchetypePony.MEASURES.connemara,
    );
    assert.deepEqual(another.body.lengths, profile.body.lengths);
    assert.deepEqual(another.bones, profile.bones);
  });
});
