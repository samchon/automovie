import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";

describe("AutoMovieArchetypeStylus", (): void => {
  // Windows Central's page of the Surface Pen; TopPC's and Wacom's of the Pro Pen 2. Metres and kilograms.
  test.each([
    ["surfacePen", 0.145, 0.0095, 0.02],
    ["proPen2", 0.155, 0.015, 0.015],
  ] as const)(
    "has its maker's sizes and keeps the author's layout: %s",
    (named, length, diameter, mass): void => {
      const layout = {
        noseLength: 0.02,
        buttonSetback: 0.05,
        buttonLength: 0.02,
        buttonTravel: 0.0003,
      };
      readObjects(
        {
          published: AutoMovieArchetypeStylus.part({ model: named }),
          custom: AutoMovieArchetypeStylus.part({ model: named, ...layout, kg: mass }),
        },
        ({ compiler, extent, weigh }) => {
          assert.ok(Math.abs(weigh("published").mass - mass) <= 1e-9, `${named} published mass`);
          const bounds = extent("custom");
          const grip = requireArchetypeFixture(
            compiler.model.product(
              { type: "reference", target: "part-model", id: "custom" },
              { type: "affordances" },
            ),
          ).find((entry) => entry.id === "grip")!;
          assert.ok(grip.surface?.type === "line", "grip line");
          for (const [name, size, figure, tol] of [
            ["length", bounds.max.z - bounds.min.z, length, 1e-9],
            ["diameter", bounds.max.x - bounds.min.x, diameter, 2e-4],
            ["mass", weigh("custom").mass, mass, 1e-9],
            // From behind the nose to the button's front edge.
            ["grasp", grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.02, 1e-9],
            ["grasp round the barrel", 2 * (grip.surface.radius ?? 0), diameter, 1e-9],
          ] as const) {
            assert.ok(Math.abs(size - figure) <= tol, `${name}: ${size} is not ${figure}`);
          }
        },
      );
    },
  );

  test("preserves mass, sites and extent across low and high detail", (): void => {
    assertPartDualDetail({
      surfacePen: AutoMovieArchetypeStylus.part({ model: "surfacePen" }),
      proPen2: AutoMovieArchetypeStylus.part({ model: "proPen2" }),
    });
  });
});
