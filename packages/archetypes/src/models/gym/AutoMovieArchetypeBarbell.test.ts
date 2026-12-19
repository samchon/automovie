import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";

/** The IWF's bars: the men's 2.2 m and 20 kg, the women's 2.01 m and 15 kg. */
const BARS = [
  ["mens", 2.2, 20],
  ["womens", 2.01, 15],
] satisfies [AutoMovieArchetypeBarbell.Kind, number, number][];

describe("AutoMovieArchetypeBarbell", (): void => {
  test("builds each IWF bar at its length and weighs it with both loads together", (): void => {
    for (const [kind, length, bar] of BARS) {
      assert.ok(Math.abs(archetypeExtent(requireArchetypeFixture(AutoMovieArchetypeBarbell.create({ kind, load: 0 }, 3)), "x").size - length) <= 1e-9, `${kind} length`);
      for (const load of [0, 12.5]) {
        const barbell = requireArchetypeFixture(AutoMovieArchetypeBarbell.create({ kind, load }, 3));
        assert.ok(Math.abs(barbell.body.mass - (bar + 2 * load)) <= 1e-9, `${kind} ${load}`);
      }
    }
  });

  test("loads the discs outward from each inner collar's outer face and keeps the heaviest load on the bar", (): void => {
    for (const [kind, length] of BARS) {
      const { load } = AutoMovieArchetypeBarbell.BANDS[kind];
      assert.ok(load !== undefined);
      const collar: number = AutoMovieArchetypeBarbell.BETWEEN / 2 + AutoMovieArchetypeBarbell.SHOULDER;
      for (const side of [10, load.maximum]) {
        const barbell = requireArchetypeFixture(AutoMovieArchetypeBarbell.create({ kind, load: side }, 3));
        const left = archetypeExtent(barbell, "x", ["discs-left"]);
        const right = archetypeExtent(barbell, "x", ["discs-right"]);
        assert.ok(Math.abs(left.low - collar) <= 1e-12 && Math.abs(right.high + collar) <= 1e-12, `${kind} ${side} against the collars`);
        assert.ok(left.high <= length / 2 + 1e-12 && right.low >= -length / 2 - 1e-12, `${kind} ${side} on the sleeves`);
      }
      const empty = requireArchetypeFixture(AutoMovieArchetypeBarbell.create({ kind, load: 0 }, 3));
      assert.equal(empty.parts.some(({ id }) => id.startsWith("discs")), false, `${kind} no discs on the empty bar`);
    }
  });

  test("refuses a grip beyond its band, naming it", (): void => {
    const { grip } = AutoMovieArchetypeBarbell.BANDS.womens;
    assert.ok(grip !== undefined);
    assertArchetypeRefused(AutoMovieArchetypeBarbell.create({ kind: "womens", grip: grip.maximum + 0.1 }, 3), { axis: "grip" });
  });
});
