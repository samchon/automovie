import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeJerseyBarrier } from "./AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeObstacle } from "./AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeObstacle.Kind, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  crosstie: (seed) => AutoMovieArchetypeCrosstie.create({}, seed),
  sandbag: (seed) => AutoMovieArchetypeSandbag.create({}, seed),
  jerseyBarrier: (seed) => AutoMovieArchetypeJerseyBarrier.create({}, seed),
  crowdBarrier: (seed) => AutoMovieArchetypeCrowdBarrier.create({}, seed),
  ropeAndPosts: (seed) => AutoMovieArchetypeRopeStanchions.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeObstacle.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(AutoMovieArchetypeObstacle.create({ kind }, seed));
      const own = requireArchetypeFixture(OWN[kind](seed));
      assert.equal(measureArchetypeBody(chosen), measureArchetypeBody(own), `${kind}@${seed}`);
    }
});

test("refuses another kind's dimension, naming it", (): void => {
  const built = AutoMovieArchetypeObstacle.create({ kind: "sandbag", ropeDiameter: 0.03 }, 1);
  assert.ok(!built.success);
  assert.match(JSON.stringify(built), /ropeDiameter/);
});
