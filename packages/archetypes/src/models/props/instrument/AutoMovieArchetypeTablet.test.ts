import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Apple's 10th-generation iPad (support.apple.com 111840): 179.5 by 248.6 by 7 mm, 477 g with Wi-Fi and 481 g cellular. */
const MODELS = [
  ["wifi", 0.477],
  ["cellular", 0.481],
] satisfies [AutoMovieArchetypeTablet.Model, number][];
const SIZE = { x: 0.1795, y: 0.2486, z: 0.007 } as const;
const STROKE = AutoMovieArchetypeTablet.BUILD.topButton.travel * SIZE.z;

describe("AutoMovieArchetypeTablet", (): void => {
  test("builds each iPad whole at Apple's size and weight, standing on its bottom edge", (): void => {
    for (const [model, mass] of MODELS) {
      readObjects({ tablet: AutoMovieArchetypeTablet.part({ model }) }, ({ extent, weigh }) => {
        const bounds = extent("tablet");
        assert.ok(Math.abs(bounds.max.x - bounds.min.x - SIZE.x) <= 1e-9, `${model} x`);
        assert.ok(Math.abs(bounds.max.y - bounds.min.y - (SIZE.y + STROKE)) <= 1e-9, `${model} y`);
        assert.ok(Math.abs(bounds.max.z - bounds.min.z - SIZE.z) <= 2e-4, `${model} z`);
        assert.ok(Math.abs(bounds.min.y) <= 1e-9, `${model} on Y zero`);
        assert.ok(Math.abs(weigh("tablet").mass - mass) <= 1e-9, `${model} mass`);
      });
    }
  });

  test("centres the display on the front inside its bezel and the power grip across the whole back", (): void => {
    const build = { display: { ...AutoMovieArchetypeTablet.BUILD.display, width: 0.8, height: 0.9 } };
    readObjects(
      { tablet: AutoMovieArchetypeTablet.part({ model: "wifi", build }) },
      ({ compiler, site }) => {
        const affordances = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "tablet" },
            { type: "affordances" },
          ),
        );
        const screen = affordances.find((entry) => entry.id === "face")!;
        assert.ok(screen.surface?.type === "patch", "display patch");
        const screenXs = screen.surface.outline.map((p) => p.x);
        const screenZs = screen.surface.outline.map((p) => p.z);
        assert.ok(
          Math.abs(screen.frame.translation.y - SIZE.y / 2) <= 1e-9 &&
            Math.abs(screen.frame.translation.z - SIZE.z / 2) <= 1e-9,
          "centred on the front",
        );
        assert.ok(
          Math.abs(Math.max(...screenXs) - Math.min(...screenXs) - 0.8 * SIZE.x) <= 1e-9 &&
            Math.abs(Math.max(...screenZs) - Math.min(...screenZs) - 0.9 * SIZE.y) <= 1e-9,
          "the whole display",
        );

        const grip = affordances.find((entry) => entry.id === "grip")!;
        assert.ok(grip.surface?.type === "line", "grip line");
        assert.ok(Math.abs(grip.frame.translation.y - SIZE.y / 2) <= 1e-9, "at the case's middle");
        assert.ok(Math.abs(site("tablet", "grip").out[2] + 1) <= 1e-9, "from the back");
        assert.ok(
          Math.abs(2 * (grip.surface.radius ?? 0) - SIZE.z) <= 1e-9 &&
            Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x - SIZE.y) <= 1e-9,
          "across the thickness, the whole height",
        );
      },
    );
    assertPartDualDetail({ wifi: AutoMovieArchetypeTablet.part({ model: "wifi" }) });
  });
});
