import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeStreetFixture } from "./AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeStreetFixture.Kind, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  trafficCone: (seed) => AutoMovieArchetypeTrafficCone.create({}, seed),
  bollard: (seed) => AutoMovieArchetypeBollard.create({}, seed),
  hydrant: (seed) => AutoMovieArchetypeFireHydrant.create({}, seed),
  lampPost: (seed) => AutoMovieArchetypeLampPost.create({}, seed),
  signPost: (seed) => AutoMovieArchetypeSignPost.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeStreetFixture.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(AutoMovieArchetypeStreetFixture.create({ kind }, seed));
      const own = requireArchetypeFixture(OWN[kind](seed));
      assert.equal(measureArchetypeBody(chosen), measureArchetypeBody(own), `${kind}@${seed}`);
    }
});

test("refuses a bollard taller than its band, naming the height", (): void => {
  const { maximum } = AutoMovieArchetypeStreetFixture.BANDS.bollard.height!;
  const built = AutoMovieArchetypeStreetFixture.create({ kind: "bollard", height: maximum * 2 }, 1);
  assert.ok(!built.success);
  assert.match(JSON.stringify(built), /height/);
});
