import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";

/**
 * Motorola's CP200d spec sheet: 61.5 by 127.7 mm, its depth and weight by
 * battery, 42 mm and 406 g on the 1400 mAh NiMH, 39 mm and 341 g on the 1600
 * mAh, 44 mm and 346 g on the 2250 mAh and 44 mm and 348 g on the 2900 mAh
 * lithium-ion battery.
 */
const MODELS = [
  ["nimh1400", 0.042, 0.406],
  ["liIon1600", 0.039, 0.341],
  ["liIon2250", 0.044, 0.346],
  ["liIon2900", 0.044, 0.348],
] satisfies [AutoMovieArchetypeRadio.Model, number, number][];
const [WIDTH, HEIGHT] = [0.0615, 0.1277];

describe("AutoMovieArchetypeRadio", (): void => {
  test("builds the CP200d on each battery at Motorola's size and weight", (): void => {
    for (const [model, depth, mass] of MODELS) {
      readObjects({ radio: AutoMovieArchetypeRadio.part({ model }) }, ({ extent, site, weigh }) => {
        const bounds = extent("radio");
        const stroke = AutoMovieArchetypeRadio.BUILD.talk.travel * depth;
        assert.ok(Math.abs(bounds.max.x - bounds.min.x - (WIDTH + stroke)) <= 1e-4, `${model} width`);
        assert.ok(Math.abs(bounds.min.y) <= 1e-9, `${model} base`);
        assert.ok(bounds.max.y > HEIGHT, `${model} antenna over the case`);
        assert.ok(Math.abs(bounds.max.z - bounds.min.z - depth) <= 1e-4, `${model} depth`);
        assert.ok(Math.abs(site("radio", "speaker").at[1] - HEIGHT / 2) <= 1e-9, `${model} case height`);
        assert.ok(Math.abs(weigh("radio").mass - mass) <= 1e-9, `${model} mass`);
      });
    }
  });

  test("lays the speaker over the whole front and the power grip across the whole back", (): void => {
    readObjects({ radio: AutoMovieArchetypeRadio.part({ model: "nimh1400" }) }, ({ compiler, site }) => {
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "radio" },
          { type: "affordances" },
        ),
      );
      const speaker = affordances.find((entry) => entry.id === "speaker")!;
      assert.ok(speaker.surface?.type === "patch", "speaker patch");
      const speakerXs = speaker.surface.outline.map((p) => p.x);
      const speakerZs = speaker.surface.outline.map((p) => p.z);
      assert.ok(
        Math.abs(speaker.frame.translation.y - HEIGHT / 2) <= 1e-9 &&
          Math.abs(speaker.frame.translation.z - 0.042 / 2) <= 1e-9,
        "centred on the front",
      );
      assert.ok(Math.abs(site("radio", "speaker").out[2] - 1) <= 1e-9, "sounding out of the front");
      assert.ok(
        Math.abs(Math.max(...speakerXs) - Math.min(...speakerXs) - WIDTH) <= 1e-9 &&
          Math.abs(Math.max(...speakerZs) - Math.min(...speakerZs) - HEIGHT) <= 1e-9,
        "the whole front",
      );

      const grip = affordances.find((entry) => entry.id === "grip")!;
      assert.ok(grip.surface?.type === "line", "grip line");
      assert.ok(Math.abs(site("radio", "grip").out[2] + 1) <= 1e-9, "from the back");
      assert.ok(
        Math.abs(2 * (grip.surface.radius ?? 0) - 0.042) <= 1e-9 &&
          Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x - HEIGHT) <= 1e-9,
        "across the thickness, the whole height",
      );
    });
    assertPartDualDetail({ nimh1400: AutoMovieArchetypeRadio.part({ model: "nimh1400" }) });
  });
});
