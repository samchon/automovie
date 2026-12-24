import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeUnevenBars } from "./AutoMovieArchetypeUnevenBars";

const location = { file: "src/models/gym/AutoMovieArchetypeUnevenBars.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.unevenBars;
/** An author's own lower, wider bars on thick posts. */
const club = {
  length: 2.2, diameter: 0.045, lowHeight: 1.4, highHeight: 2.3, diagonal: 1.5, mass: 140,
  between: 1.9, post: 0.09, foot: 0.05, footWidth: 0.2, overhang: 0.4,
  guySpan: 5, guyDepth: 3.6, guyDiameter: 0.008,
} as const;

describe("AutoMovieArchetypeUnevenBars", (): void => {
  test("stands each rail on two posts over shared feet at every size", (): void => {
    for (const [params, seed] of [[gym, 1], [club, undefined]] as const) {
      const { model, reader, site } = prepareArchetype(
        AutoMovieArchetypeUnevenBars.create({ location, ...params }, seed),
      );
      const size = model.dimensions as Record<string, number>;
      if (seed === undefined)
        for (const [key, value] of Object.entries(club)) assertNear(size[key]!, value, key);
      assertNear(archetypeExtent(reader, "y", ["lowBar"]).high, size.lowHeight!, "low upper edge");
      assertNear(archetypeExtent(reader, "y", ["highBar"]).high, size.highHeight!, "high upper edge");
      const low = site("lowBar");
      const high = site("highBar");
      assert.ok(
        Math.abs(Math.hypot(high.y - low.y, high.z - low.z) - size.diagonal! - size.diameter!) < 1e-6,
        "the inner diagonal",
      );
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const foot = [`foot-${side}`];
        assertNear(archetypeExtent(reader, "y", foot).low, 0, `${side} foot on the floor`);
        assertNear(archetypeExtent(reader, "y", foot).high, size.foot!, `${side} foot's thickness`);
        assertNear(archetypeExtent(reader, "x", foot).size, size.footWidth!, `${side} foot's width`);
        assertNear(archetypeExtent(reader, "z", foot).size, high.z - low.z + 2 * size.overhang!, `${side} foot's reach`);
        for (const bar of ["lowBar", "highBar"]) {
          const post = archetypeExtent(reader, "x", [`${bar}-post-${side}`]);
          assertNear((post.low + post.high) / 2, sign * size.between! / 2, `${bar} ${side} post`);
          assertNear(archetypeExtent(reader, "y", [`${bar}-post-${side}`]).low, size.foot!, `${bar} ${side} post on its foot`);
        }
      }
    }
  });

  test("holds every post to the floor with a cable of its own", (): void => {
    const { model } = prepareArchetype(AutoMovieArchetypeUnevenBars.create({ location, ...club }));
    assert.deepEqual(model.spans.map(({ id }) => id).sort(), [
      "guy-highBar-left", "guy-highBar-right", "guy-lowBar-left", "guy-lowBar-right",
    ]);
  });

  test("refuses a post wider than its foot and posts beyond the rail", (): void => {
    const create = (params: Partial<AutoMovieArchetypeUnevenBars.IParams>) =>
      AutoMovieArchetypeUnevenBars.create({ location, ...club, ...params });
    assertArchetypeRefused(create({ post: 0.3 }), /Bar-post-\w+ reaches .* over the edge of a face of foot-/);
    assertArchetypeRefused(create({ between: 2.4 }), /The posts stand under the rail/);
  });
});
