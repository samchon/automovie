import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBird } from "./AutoMovieArchetypeBird";
import { AutoMovieArchetypeFrog } from "./AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect } from "./AutoMovieArchetypeInsect";
import { AutoMovieArchetypeMyriapod } from "./AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode } from "./AutoMovieArchetypeNematode";
import { AutoMovieArchetypeSnake } from "./AutoMovieArchetypeSnake";
import { AutoMovieArchetypeSpider } from "./AutoMovieArchetypeSpider";

test("registers wildlife animal part assemblies across non-quadrupeds and keyed repeats", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const entries: readonly (readonly [string, IAutoMoviePartUse])[] = [
      ["wild-bird", A.use(AutoMovieArchetypeBird.part())],
      ["wild-frog", A.use(AutoMovieArchetypeFrog.part())],
      ["wild-insect", A.use(AutoMovieArchetypeInsect.part())],
      ["wild-myriapod", A.use(AutoMovieArchetypeMyriapod.part())],
      ["wild-nematode", A.use(AutoMovieArchetypeNematode.part())],
      ["wild-snake", A.use(AutoMovieArchetypeSnake.part())],
      ["wild-spider", A.use(AutoMovieArchetypeSpider.part())],
    ];

    for (const [id, root] of entries) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Non-quadruped structural variants: wingless ant, dragonfly, keyed myriapod segment count,
    // contrasting bird wingspan, frog scale, nematode taper, snake length, spider legs.
    assert.equal(changes("wild-bird", A.use(AutoMovieArchetypeBird.part({ span: 1.1, length: 0.5 }))), true);
    assert.equal(changes("wild-frog", A.use(AutoMovieArchetypeFrog.part({ length: 0.14, massKg: 0.18 }))), true);
    assert.equal(changes("wild-insect", A.use(AutoMovieArchetypeInsect.part({ wingPairs: 0 }))), true);
    assert.equal(changes("wild-insect", A.use(AutoMovieArchetypeInsect.part({ wingPairs: 2 }))), true);
    assert.equal(changes("wild-myriapod", A.use(AutoMovieArchetypeMyriapod.part({ segments: 6 }))), true);
    assert.equal(changes("wild-nematode", A.use(AutoMovieArchetypeNematode.part({ length: 0.3, taper: [0.5, 1, 0.5] }))), true);
    assert.equal(changes("wild-snake", A.use(AutoMovieArchetypeSnake.part({ length: 2.0, massKg: 1.2 }))), true);
    assert.equal(changes("wild-spider", A.use(AutoMovieArchetypeSpider.part({ length: 0.09, massKg: 0.06 }))), true);
  } finally {
    session.close();
  }
});

test("keeps mass, places and size of wildlife animal parts in high detail", () =>
  assertHighDetailKeeps({
    bird: AutoMovieArchetypeBird.part(),
    frog: AutoMovieArchetypeFrog.part(),
    insect: AutoMovieArchetypeInsect.part(),
    myriapod: AutoMovieArchetypeMyriapod.part({ segments: 4 }),
    nematode: AutoMovieArchetypeNematode.part(),
    snake: AutoMovieArchetypeSnake.part(),
    spider: AutoMovieArchetypeSpider.part(),
  }));
