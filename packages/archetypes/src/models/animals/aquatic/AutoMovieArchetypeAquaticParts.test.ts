import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrab } from "./AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";
import { AutoMovieArchetypeJellyfish } from "./AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeSquid } from "./AutoMovieArchetypeSquid";

test("registers aquatic animal part assemblies and tracks articulated structural variations", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const crab = A.use(AutoMovieArchetypeCrab.part());
    const fish = A.use(AutoMovieArchetypeFish.part());
    const jellyfish = A.use(AutoMovieArchetypeJellyfish.part());
    const squid = A.use(AutoMovieArchetypeSquid.part());

    for (const [id, root] of [
      ["aquatic-crab", crab],
      ["aquatic-fish", fish],
      ["aquatic-jellyfish", jellyfish],
      ["aquatic-squid", squid],
    ] as const) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Distinct proportions, fin/caudal sizes (unclamped H5), limb counts and contraction channels
    // each yield distinct compiler roots without mutating unrelated models.
    assert.equal(changes("aquatic-crab", A.use(AutoMovieArchetypeCrab.part({ width: 0.14, legPairs: 5 }))), true);
    assert.equal(changes("aquatic-fish", A.use(AutoMovieArchetypeFish.part({ length: 0.4, caudalSpread: 0.15 }))), true);
    assert.equal(changes("aquatic-jellyfish", A.use(AutoMovieArchetypeJellyfish.part({ tentacles: 4, arms: 2 }))), true);
    assert.equal(changes("aquatic-squid", A.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), true);
    assert.equal(changes("aquatic-squid", A.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), false);
  } finally {
    session.close();
  }
});

test("keeps mass, places and size of aquatic animal parts in high detail", () =>
  assertHighDetailKeeps({
    crab: AutoMovieArchetypeCrab.part(),
    fish: AutoMovieArchetypeFish.part(),
    jellyfish: AutoMovieArchetypeJellyfish.part(),
    squid: AutoMovieArchetypeSquid.part(),
  }));
