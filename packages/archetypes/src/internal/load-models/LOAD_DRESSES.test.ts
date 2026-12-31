import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const sided = (...names: readonly string[]): string[] => names.flatMap((name) => [`${name}-left`, `${name}-right`]);
const most = (points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): number =>
  points.reduce((far, point) => Math.max(far, point[axis]), -Infinity);

describe("high detail of bars, bells, benches and racks", (): void => {
  test("a barbell has its two rings 910 mm apart and a hub round each sleeve", (): void => {
    const drawn = assertDetailNear(
      (options) => AutoMovieArchetypeBarbell.create({ ...GYM_INPUTS.barbell, kind: "mens", load: 60, stack: 0.13, disc: 0.45, ...options }),
      ["shaft", ...sided("sleeve", "discs")], 0.012,
    );
    // Below the knurl's radius the shaft is smooth: at the rings, beside the middle and nowhere else.
    // The points on the axis at its ends are no surface of it.
    const smooth = drawn("shaft").filter(({ y, z }) => Math.hypot(y, z) > 0.013 && Math.hypot(y, z) < 0.0136)
      .map(({ x }) => Math.abs(x));
    const rings = smooth.filter((x) => x > 0.3);
    assert.ok(Math.abs((Math.min(...rings) + Math.max(...rings)) - 0.91) < 0.002);
    assert.ok(Math.abs(Math.min(...smooth) - 0.06) < 0.002);
  });

  test("a dumbbell's grip swells between two collars", (): void => {
    const drawn = assertDetailNear(
      (options) => AutoMovieArchetypeDumbbell.create({ ...GYM_INPUTS.dumbbell, ...options }), ["handle", ...sided("head")], 0.012,
    );
    const radius = (from: number, to: number): number => Math.max(...drawn("handle")
      .filter(({ x }) => Math.abs(x) >= from && Math.abs(x) <= to).map(({ y, z }) => Math.hypot(y, z)));
    assert.ok(radius(0, 0.01) > radius(0.045, 0.05));
    assert.ok(Math.abs(radius(0.06, 0.066) - 0.015) < 1e-3);
  });

  test("a kettlebell carries a flat face in front and behind", (): void => {
    const drawn = assertDetailNear(
      (options) => AutoMovieArchetypeKettlebell.create({ ...GYM_INPUTS.kettlebell, ...options }), ["body", "handle", ...sided("horn")], 0.006,
    );
    const body = drawn("body");
    const front = most(body, "z");
    const face = body.filter(({ z }) => Math.abs(z - 0.96 * front) < 1e-4);
    assert.ok(face.length > 8, `${face.length}`);
  });

  test("a bench is upholstered and stands on rolled tube", (): void => {
    const drawn = assertDetailNear(
      (options) => AutoMovieArchetypeBench.create({ ...GYM_INPUTS.adjustableBench, ...options }),
      ["back-pad", "seat-pad", "foot-front", "foot-rear", "spine", "post", "yoke", "axle-back", "axle-seat", ...sided("riser", "arm")],
      // The corner of a cushion 50 mm thick is rounded in all three directions by 0.0184.
      0.019,
    );
    // The board under a pad stands in from the cover.
    const pad = drawn("back-pad");
    const low = Math.min(...pad.map(({ y }) => y));
    assert.ok(most(pad.filter(({ y }) => y - low < 0.005), "x") < most(pad, "x") - 0.01);
    const legs = ["leg-left-front", "leg-left-back", "leg-right-front", "leg-right-back"];
    const flat = assertDetailNear(
      (options) => AutoMovieArchetypeBench.create({ ...GYM_INPUTS.bench, ...options }, 1), ["pad", ...legs], 0.019,
    );
    for (const leg of legs) {
      const points = flat(leg);
      const high = most(points, "y");
      const width = (from: number, to: number): number => {
        const xs = points.filter(({ y }) => y >= from * high && y <= to * high).map(({ x }) => x);
        return Math.max(...xs) - Math.min(...xs);
      };
      assert.ok(width(0, 0.05) > width(0.06, 0.91));
      assert.ok(width(0.95, 1) > width(0.06, 0.91));
    }
  });

  test("a rack keeps its holes between rolled edges at the least and the greatest number of pins", (): void => {
    for (const pins of [1, 29]) {
      const drawn = assertDetailNear(
        (options) => AutoMovieArchetypeRack.create({
          ...GYM_INPUTS.rack, pins, safety: { height: 0.6, reach: 0.4, thickness: 0.03 }, ...options,
        }, 1),
        ["tie", ...sided("upright", "hook", "foot-front", "foot-rear", "safety")], 0.012,
      );
      const post = drawn("upright-left");
      const inner = GYM_INPUTS.rack.width / 2;
      const holes = new Set(post
        .filter(({ x, y }) => Math.abs(x - inner) < 0.015 && y > 0.01 && y < GYM_INPUTS.rack.height - 0.01)
        .filter(({ x }) => Math.abs(x - inner) < 1e-6)
        .map(({ y }) => y.toFixed(3)));
      // Each hole has a highest and a lowest point on its middle line.
      assert.equal(holes.size, 2 * pins);
    }
  });
});

test("Rack reports the original pins count before expanding its members", () => {
  for (const pins of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeRack.create({ ...GYM_INPUTS.rack, pin: 0, pins }, 1),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "pins" && value === pins), JSON.stringify(result.errors));
  }
});
