import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";

describe("AutoMovieArchetypeMule profile", (): void => {
  test("keeps the read figures and mass and transfers the sex's ear donor", (): void => {
    for (const sex of ["female", "male"] as const) {
      const figures = AutoMovieArchetypeMule.MEASURES[sex];
      const profile = AutoMovieArchetypeMule.profile(figures, sex);
      assert.equal(profile.archetype, AutoMovieArchetypeMule.ARCHETYPE);
      assert.equal(profile.names.saddle, "saddle mule");
      assert.deepEqual(profile.figures, figures);
      assert.equal(profile.mass, figures.mass);
    }
    const female = AutoMovieArchetypeMule.profile(AutoMovieArchetypeMule.MEASURES.female, "female");
    const male = AutoMovieArchetypeMule.profile(AutoMovieArchetypeMule.MEASURES.male, "male");
    assert.notDeepEqual(female.body.head.ears, male.body.head.ears);
    assert.deepEqual(
      AutoMovieArchetypeMule.profile(AutoMovieArchetypeMule.MEASURES.female).body.head.ears,
      female.body.head.ears,
    );
  });
});
