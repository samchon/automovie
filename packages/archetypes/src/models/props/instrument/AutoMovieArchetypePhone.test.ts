import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

const THICKNESS = 0.0078;
const STROKE = AutoMovieArchetypePhone.BUILD.sideButton.travel * THICKNESS;

describe("AutoMovieArchetypePhone", (): void => {
  // Apple's specifications 121029 and 121030, metres and kilograms.
  test.each([
    ["iphone16", 0.0716, 0.1476, 0.17],
    ["iphone16Plus", 0.0778, 0.1609, 0.199],
  ] as const)("has its maker's sizes: %s", (named, width, height, mass) => {
    readObjects({ phone: AutoMovieArchetypePhone.part({ model: named }) }, ({ extent, weigh }) => {
      const bounds = extent("phone");
      for (const [name, size, figure, tol] of [
        ["width", bounds.max.x - bounds.min.x, width + STROKE, 1e-9],
        ["height", bounds.max.y - bounds.min.y, height, 1e-9],
        ["thickness", bounds.max.z - bounds.min.z, THICKNESS, 2e-4],
        ["mass", weigh("phone").mass, mass, 1e-9],
      ] as const) {
        assert.ok(Math.abs(size - figure) <= tol, `${name}: ${size} is not ${figure}`);
      }
    });
  });

  test("lays out its glass, lens, grip and pinch on the case", (): void => {
    const width = 0.0716;
    const height = 0.1476;
    const middle = height / 2;
    const near = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);

    readObjects({ phone: AutoMovieArchetypePhone.part({ model: "iphone16" }) }, ({ compiler, site }) => {
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "phone" },
          { type: "affordances" },
        ),
      );
      const screen = affordances.find((entry) => entry.id === "face")!;
      assert.ok(screen.surface?.type === "patch", "screen patch");
      const screenXs = screen.surface.outline.map((p) => p.x);
      const screenZs = screen.surface.outline.map((p) => p.z);
      near(screen.frame.translation.x, 0, "glass across");
      near(screen.frame.translation.y, middle, "glass up");
      assert.ok(
        Math.max(...screenXs) - Math.min(...screenXs) < width &&
          Math.max(...screenZs) - Math.min(...screenZs) < height,
        "the glass lies inside the front's edges",
      );

      const lens = site("phone", "lens");
      near(lens.at[2], -THICKNESS / 2, "lens on the back");
      near(lens.out[2], -1, "lens looks out of the back");
      assert.ok(lens.at[1] > middle, "the lens sits high");

      const grip = affordances.find((entry) => entry.id === "grip")!;
      assert.ok(grip.surface?.type === "line", "grip line");
      const gripLength = grip.surface.points[1]!.x - grip.surface.points[0]!.x;
      near(2 * (grip.surface.radius ?? 0), THICKNESS, "grip across the thickness");
      near(site("phone", "grip").out[2], -1, "grip on the back");
      assert.ok(
        gripLength < height && grip.frame.translation.y - gripLength / 2 >= -1e-9,
        "the grip lies on the case",
      );
      assert.ok(grip.frame.translation.y < middle, "the grip holds the lower half");

      const pinch = affordances.find((entry) => entry.id === "pinch")!;
      assert.ok(pinch.surface?.type === "line", "pinch line");
      near(pinch.surface.points[1]!.x - pinch.surface.points[0]!.x, width, "pinch across the width");
      near(2 * (pinch.surface.radius ?? 0), THICKNESS, "pinch over the thickness");
      assert.ok(
        pinch.frame.translation.y > 0 && pinch.frame.translation.y < grip.frame.translation.y,
        "the pinch is below the grip",
      );
    });
    assertPartDualDetail({ iphone16: AutoMovieArchetypePhone.part({ model: "iphone16" }) });
  });
});
