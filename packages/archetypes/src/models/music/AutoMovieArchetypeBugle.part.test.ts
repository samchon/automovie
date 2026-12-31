import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBugle } from "./AutoMovieArchetypeBugle";

// The bell of 126 mm lies on its rim, and the mouthpiece is 1.9 tubes of 13 mm wide.
test("lays the bugle part on the rim of its bell", () =>
  assertObjectPart(AutoMovieArchetypeBugle.part(), {
    kg: 0.68,
    size: [0.381, 0.126, 0.20135],
    tolerance: 1e-3,
  }));

test("weighs a bugle part of stated sizes by its brass", () =>
  assertMatterMass(AutoMovieArchetypeBugle.part({ length: 0.381 }), 0.68));

test("keeps the lips and the bell of the bugle part at the ends of its length", () =>
  readObjects({ bugle: AutoMovieArchetypeBugle.part(), long: AutoMovieArchetypeBugle.part({ length: 0.42 }) }, ({ site }) => {
    // The run behind the mouthpiece of 52 mm ends 37.8 mm and half a tube before the bell's throat.
    assertTriple(site("bugle", "grip").at, [-0.02615, 0.063, 0.063], "grip");
    for (const [id, end] of [["bugle", 0.1905], ["long", 0.21]] as const) {
      assertTriple(site(id, "mouthpiece").at, [-end, 0.063, 0.063], `lips of ${id}`);
      assertTriple(site(id, "mouthpiece").out, [-1, 0, 0], `lips of ${id}`);
      assertTriple(site(id, "bell").at, [end, 0.063, -0.063], `bell of ${id}`);
      assertTriple(site(id, "bell").out, [1, 0, 0], `bell of ${id}`);
    }
  }));

test("the folded bugle's hand space ends between the cup and the front bend", () =>
  readObjects({
    horn: AutoMovieArchetypeBugle.part({
      bell: 0.14, flare: 0.12, length: 0.42, tube: 0.014, kg: 0.76,
      build: { fold: 0.4, mouthpiece: { ...AutoMovieArchetypeBugle.BUILD.mouthpiece, length: 4 } },
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("horn", "mouthpiece").at, [-0.21, 0.07, 0.07], "lips");
    assertTriple(site("horn", "bell").at, [0.21, 0.07, -0.07], "bell");
    // The 56 mm cup ends at -154 mm. The 42 mm bend starts at 41 mm.
    assertTriple(site("horn", "grip").at, [-0.0565, 0.07, 0.07], "free tube");
    assert.ok(Math.abs(weigh("horn").mass - 0.76) <= 1e-9);
  }));
