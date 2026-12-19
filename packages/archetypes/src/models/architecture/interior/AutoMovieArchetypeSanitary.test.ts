import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeSanitary.Kind, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  washbasin: (seed) => AutoMovieArchetypeWashbasin.create({}, seed),
  toilet: (seed) => AutoMovieArchetypeToilet.create({}, seed),
  bathtub: (seed) => AutoMovieArchetypeBathtub.create({}, seed),
  shower: (seed) => AutoMovieArchetypeShower.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeSanitary.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(AutoMovieArchetypeSanitary.create({ kind }, seed));
      const own = requireArchetypeFixture(OWN[kind](seed));
      assert.equal(measureArchetypeBody(chosen), measureArchetypeBody(own), `${kind}@${seed}`);
    }
});

test("refuses a washbasin rim above its band, naming the rim", (): void => {
  const { maximum } = AutoMovieArchetypeSanitary.BANDS.washbasin.rim!;
  const built = AutoMovieArchetypeSanitary.create({ kind: "washbasin", rim: maximum * 2 }, 1);
  assert.ok(!built.success);
  assert.match(JSON.stringify(built), /rim/);
});
