import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { BedConstructionCribContact } from "./BedConstructionCribContact";
import { cribCareBedConstruction } from "./cribCareBedConstruction";
import { drawBedConstruction } from "./drawBedConstruction";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const INCH: number = AutoMovieArchetypeUnits.INCH;

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

/** A full-size crib at the nominal 28 in by 52 3/8 in interior, its rails 35 in up, the support 26 in under them and a 6 in mattress. */
function crib(width: number = 28 * INCH, length: number = (52 + 3 / 8) * INCH) {
  const { builder, d } = requireArchetypeFixture(drawBedConstruction<BedConstructionCribContact>(
    "crib",
    { width, length },
    2,
  ));
  cribCareBedConstruction(builder, d);
  return builder.build(25);
}

describe("cribCareBedConstruction", (): void => {
  test("seats every slat between rails running from post to post at the interior limits", (): void => {
    for (const [width, length] of [
      [28, 52.375],
      [27.375, 52.375],
      [28.625, 52.375],
      [28, 51.75],
      [28, 53],
    ] as const) {
      const bed = crib(width * INCH, length * INCH);
      const shapes = bed.shapes();
      const deck = archetypeExtent(shapes, "y", ["support"]);
      for (const [row, cap, axis, cross, start, end, positive] of [
        ["side-a", "rail-left", "z", "x", "post-3", "post-1", true],
        ["side-b", "rail-right", "z", "x", "post-4", "post-2", false],
        ["end-a", "rail-end-a", "x", "z", "post-2", "post-1", true],
        ["end-b", "rail-end-b", "x", "z", "post-4", "post-3", false],
      ] as const) {
        const base: string = `base-${row}`;
        const lower = archetypeExtent(shapes, "y", [base]);
        const upper = archetypeExtent(shapes, "y", [cap]);
        const foot = archetypeExtent(shapes, cross, [base]);
        const top = archetypeExtent(shapes, cross, [cap]);
        const panel = archetypeExtent(shapes, cross, ["support"]);
        near(positive ? foot.low : foot.high, positive ? panel.high : panel.low, base);
        near(lower.high, deck.high, base);
        const from: number = archetypeExtent(shapes, axis, [start]).high;
        const to: number = archetypeExtent(shapes, axis, [end]).low;
        if (axis === "z") {
          const grip = bed.affordance(positive ? "leftRail" : "rightRail");
          near(grip.frame.translation.z - grip.length! / 2, from, "start of grip");
          near(grip.frame.translation.z + grip.length! / 2, to, "end of grip");
          near(grip.frame.translation.x, (top.low + top.high) / 2, "grip centre");
        }
        for (const rail of [base, cap]) {
          const span = archetypeExtent(shapes, axis, [rail]);
          near(span.low, from, rail);
          near(span.high, to, rail);
        }
        const slats = shapes.filter((shape) => shape.id.startsWith(`slat-${row}-`));
        assert.ok(slats.length >= 2, row);
        const run = archetypeExtent(slats, axis);
        const limit: number = 2.375 * INCH;
        assert.ok(run.low - from <= limit + 1e-9, `${row} first slat`);
        assert.ok(to - run.high <= limit + 1e-9, `${row} last slat`);
        for (const slat of slats) {
          const height = archetypeExtent([slat], "y");
          const across = archetypeExtent([slat], cross);
          const along = archetypeExtent([slat], axis);
          near(height.low, lower.high, slat.id);
          near(height.high, upper.low, slat.id);
          // A flat slat end can touch a round rail only under its axis.
          near((across.low + across.high) / 2, (top.low + top.high) / 2, slat.id);
          assert.ok(across.low >= foot.low && across.high <= foot.high, slat.id);
          assert.ok(along.low >= from && along.high <= to, slat.id);
        }
      }
    }
  });

  test("rests the mattress on a support 26 in under the 35 in rails (16 CFR 1508.3)", (): void => {
    const bed = crib();
    near(bed.affordance("surface").frame.translation.y, (35 - 26 + 6) * INCH, "mattress top");
    for (const id of ["leftRail", "rightRail"] satisfies ("leftRail" | "rightRail")[]) {
      const rail = bed.affordance(id);
      assert.equal(rail.kind, "bar");
      near(archetypeExtent(bed, "y", [id === "leftRail" ? "rail-left" : "rail-right"]).high, 35 * INCH, `${id} top`);
    }
  });

  test("leaves no clear gap wider than 2 3/8 in between neighbouring slats (16 CFR 1508.4)", (): void => {
    const bed = crib();
    const gap: number = (2 + 3 / 8) * INCH;
    for (const [prefix, axis] of [
      ["slat-side-a-", "z"],
      ["slat-end-a-", "x"],
    ] satisfies [string, "x" | "z"][]) {
      const slats = bed.parts.filter((part) => part.id.startsWith(prefix)).map((part) => archetypeExtent(bed, axis, [part.id]));
      assert.ok(slats.length >= 2, prefix);
      slats.sort((a, b) => a.low - b.low);
      for (let k = 1; k < slats.length; ++k) {
        const before = slats[k - 1];
        const after = slats[k];
        assert.ok(before !== undefined && after !== undefined);
        assert.ok(after.low - before.high <= gap + 1e-9, `${prefix}${k}: ${after.low - before.high}`);
      }
    }
  });
});
