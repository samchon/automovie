import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";

/**
 * Ricoh's GR III (ricoh-imaging.co.jp) 109.4 by 61.9 by 33.2 mm and 257 g, and
 * Fujifilm's X100VI (fujifilm-dsc.com) 128.0 by 74.8 by 55.3 mm and 521 g,
 * including lens, battery and card. The body strips are 26.5 and 33.2 mm deep.
 */
const MODELS = [
  ["grIII", 0.1094, 0.0619, 0.0265, 0.0332, 0.257],
  ["x100vi", 0.128, 0.0748, 0.0332, 0.0553, 0.521],
] satisfies [AutoMovieArchetypeCamera.Model, number, number, number, number, number][];

describe("AutoMovieArchetypeCamera", (): void => {
  test("builds each read body whole at its maker's size and weight, the lens standing before it", (): void => {
    for (const [model, width, height, thickness, depth, mass] of MODELS) {
      readObjects({ camera: AutoMovieArchetypeCamera.part({ model }) }, ({ extent, site, weigh }) => {
        const bounds = extent("camera");
        assert.ok(Math.abs(bounds.max.x - bounds.min.x - width) <= 3e-4, `${model} width`);
        assert.ok(Math.abs(bounds.max.y - bounds.min.y - height) <= 1e-9, `${model} height`);
        assert.ok(Math.abs(bounds.max.z - bounds.min.z - depth) <= 3e-4, `${model} depth`);
        assert.ok(Math.abs(site("camera", "face").at[2] + thickness / 2) <= 1e-9, `${model} rear face`);
        assert.ok(
          Math.abs(site("camera", "lens").at[2] - (depth - thickness / 2)) <= 1e-9,
          `${model} lens before body`,
        );
        assert.ok(Math.abs(weigh("camera").mass - mass) <= 1e-9, `${model} mass`);
      });
    }
  });

  test("holds the body by a power grip on the grip bar at -X, the shutter atop it, and braces the lower +X edge from below", (): void => {
    readObjects({ camera: AutoMovieArchetypeCamera.part({ model: "grIII" }) }, ({ compiler, site }) => {
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "camera" },
          { type: "affordances" },
        ),
      );
      const grip = affordances.find((entry) => entry.id === "grip")!;
      assert.ok(grip.surface?.type === "line", "grip line");
      assert.ok(Math.abs(2 * (grip.surface.radius ?? 0) - 0.0265) <= 1e-9, "grip thickness");
      assert.ok(
        Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x - 0.0619) <= 1e-9,
        "grip height",
      );
      const gripPort = site("camera", "grip");
      assert.ok(Math.abs(gripPort.out[0] + 1) <= 1e-9, "taken from -X");
      assert.ok(Math.abs(gripPort.at[0] - (-0.1094 / 2 + 0.0265 / 2)) <= 1e-9, "bar at -X");
      assert.ok(Math.abs(site("camera", "buttonPush").at[1] - 0.0619) <= 1e-9, "shutter atop bar");

      const support = affordances.find((entry) => entry.id === "support")!;
      assert.ok(support.surface?.type === "line", "support line");
      const supportPort = site("camera", "support");
      assert.ok(Math.abs(supportPort.at[0] - 0.1094 / 2) <= 1e-9, "on the +X edge");
      assert.ok(Math.abs(supportPort.out[1] + 1) <= 1e-9, "from below");
      assert.ok(Math.abs(2 * (support.surface.radius ?? 0) - 0.0619) <= 1e-9, "across body height");
    });
  });

  test("preserves mass, sites and extent across low and high detail", (): void => {
    assertPartDualDetail({
      grIII: AutoMovieArchetypeCamera.part({ model: "grIII" }),
      x100vi: AutoMovieArchetypeCamera.part({ model: "x100vi" }),
    });
  });
});
