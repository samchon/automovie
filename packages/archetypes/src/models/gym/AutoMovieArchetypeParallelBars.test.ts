import { PARALLEL_BARS_BANDS } from "../../internal/suspended-apparatus/PARALLEL_BARS_BANDS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeParallelBars } from "./AutoMovieArchetypeParallelBars";

const { parallelBars, dipStation } = GYM_INPUTS.parallel;
/** An author's own low bars for children. */
const low = {
  kind: "parallelBars", top: 1.2, length: 2.2, diameter: 0.045, rise: 0.055, posts: 1.4,
  spacing: 0.42, upright: 0.03, girder: 0.1, mass: 90, sag: 0.06,
} as const;
/** An author's own low dip station on long feet. */
const dips = {
  kind: "dipStation", height: 0.9, length: 0.5, diameter: 0.05, posts: 0.3,
  spacing: 0.6, upright: 0.03, girder: 0.08, foot: 0.25, mass: 25,
} as const;

describe("AutoMovieArchetypeParallelBars", (): void => {
  test("draws gymnastics' rails within the norm's tolerances and ties their girders", (): void => {
    for (const [params, seed] of [[parallelBars, 1], [parallelBars, 7], [low, undefined]] as const) {
      const { model, reader } = prepareArchetype(AutoMovieArchetypeParallelBars.create({ ...params }, seed));
      const size = model.dimensions as Record<string, number>;
      for (const side of ["left", "right"]) {
        const rail = archetypeExtent(reader, "y", [`bar-${side}`]);
        assertNear(rail.high, size.top!, `${side} upper edge`);
        assertNear(rail.size, size.rise!, `${side} vertical section`);
        assertNear(archetypeExtent(reader, "x", [`bar-${side}`]).size, size.diameter!, `${side} lateral section`);
        for (const end of ["front", "back"]) {
          const post = archetypeExtent(reader, "y", [`upright-${side}-${end}`]);
          assertNear(post.high, rail.low, `${side} ${end} post under its rail`);
          assertNear(post.low, size.girder!, `${side} ${end} post on its girder`);
        }
        assertNear(archetypeExtent(reader, "y", [`girder-${side}`]).low, 0, `${side} girder on the floor`);
      }
      for (const end of ["front", "back"]) {
        const tie = archetypeExtent(reader, "x", [`crossbar-${end}`]);
        assertNear(tie.high, archetypeExtent(reader, "x", ["girder-left"]).low, `${end} tie at the left girder`);
        assertNear(tie.low, archetypeExtent(reader, "x", ["girder-right"]).high, `${end} tie at the right girder`);
      }
      if (seed === undefined) {
        assertNear(size.top!, low.top, "the author's upper edge");
        assertNear(size.length!, low.length, "the author's length");
      } else {
        assert.ok(size.top! >= PARALLEL_BARS_BANDS.parallelBars.top!.minimum && size.top! <= PARALLEL_BARS_BANDS.parallelBars.top!.maximum, `${size.top}`);
        assert.ok(size.length! >= PARALLEL_BARS_BANDS.parallelBars.length!.minimum && size.length! <= PARALLEL_BARS_BANDS.parallelBars.length!.maximum, `${size.length}`);
      }
    }
  });

  test("stands a dip station on feet outward and leaves the way in open", (): void => {
    for (const params of [dipStation, dips]) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeParallelBars.create({ ...params }, 1),
      );
      assert.ok(!model.parts.some(({ id }) => id.startsWith("crossbar")));
      assertNear(site("leftGrip").y, params.height, "bar height");
      assertNear(site("leftGrip").x - site("rightGrip").x, params.spacing, "between the bars");
      assertNear(affordance("leftGrip").length!, params.length, "bar length");
      const reach = (model.dimensions as Record<string, number>).foot!;
      if ("foot" in params) assertNear(reach, params.foot, "the author's foot");
      for (const end of ["front", "back"]) {
        const left = archetypeExtent(reader, "x", [`foot-left-${end}`]);
        const right = archetypeExtent(reader, "x", [`foot-right-${end}`]);
        assertNear(left.low, archetypeExtent(reader, "x", ["girder-left"]).high, `left ${end} foot`);
        assertNear(right.high, archetypeExtent(reader, "x", ["girder-right"]).low, `right ${end} foot`);
        assertNear(left.size, reach, `left ${end} reach`);
        assertNear(archetypeExtent(reader, "y", [`foot-left-${end}`]).low, 0, `left ${end} foot on the floor`);
      }
    }
  });

  test("builds bars of no kind from the sizes their author states", (): void => {
    const { kind: _kind, foot, ...round } = dips;
    for (const [params, feet, oval] of [[round, false, false], [{ ...round, foot, rise: 0.06 }, true, true]] as const) {
      const { model, reader, site } = prepareArchetype(AutoMovieArchetypeParallelBars.create(params));
      const has = (part: string): boolean => model.parts.some(({ id }) => id.startsWith(part));
      assert.equal(has("foot-"), feet);
      assert.equal(has("crossbar-"), !feet);
      assertNear(site("leftGrip").y, round.height, "height");
      assertNear(archetypeExtent(reader, "y", ["bar-left"]).size, oval ? 0.06 : round.diameter, "a rail's height");
    }
  });

  test("reports girders that would meet and posts outside their rail", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeParallelBars.create({ ...dipStation, spacing: 0.05 }, 1),
      /girder-left enters .* into girder-right/,
    );
    assertArchetypeFault(
      AutoMovieArchetypeParallelBars.create({ ...low, posts: 2.2 }),
      /Columns must fit under the rail/,
    );
  });
});
