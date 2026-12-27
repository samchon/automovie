import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePackingTools as PackingTools } from "./AutoMovieArchetypePackingTools";

test("lays a box cutter and stands a tape dispenser at its size and mass", () => {
  assertObjectPart(PackingTools.part({ kind: "boxCutter" }), {
    kg: 0.09,
    size: [0.036, 0.024, 0.16],
  });
  // The roll of 110 mm rests 12 mm over the handle of 110 mm.
  assertObjectPart(PackingTools.part({ kind: "packingTapeDispenser" }), {
    kg: 0.55,
    size: [0.056, 0.232, 0.055 + 0.055 + 0.0002 + 0.02 + 0.0002],
    bare: ["roller"],
  });
});

test("pushes the blade out by the thumb", () =>
  readObjects({ cutter: PackingTools.part({ kind: "boxCutter", sliderTravel: 0.05 }) }, ({ site }) => {
    for (const bladeSlider of [0, 0.05]) {
      const at = (name: string) => site("cutter", name, { bladeSlider }).at;
      assertTriple(at("tip"), [0.009, 0.009, 0.16 + bladeSlider], "tip");
      assertTriple(
        at("bladeSliderPush"),
        [0, 0.024, 0.16 - 0.05 - 0.013 + bladeSlider],
        "thumb",
      );
    }
  }));

test("turns the roll against the roller and thins it by the tape that leaves", () =>
  readObjects(
    { tape: PackingTools.part({ kind: "packingTapeDispenser", rollDiameter: 0.12 }) },
    ({ compiler, port }) => {
      // The tape runs over both at one speed, and the roll is six times as thick.
      const turn: number = (-15 * Math.PI) / 180;
      assertTriple(
        port("tape", "joint:tapeRoll", { roller: 90 }).along,
        [0, -Math.cos(turn), -Math.sin(turn)],
        "roll",
      );
      const reader = compiler.parts.prepare("tape", { ports: [], controls: ["unwound", "thinned"] });
      assert.ok(reader.success);
      for (const unwound of [0, 0.3, 1]) {
        const pose = reader.value.pose({ unwound });
        assert.ok(pose.success);
        // What is left has its share of the ring between the core of 76 mm and the roll.
        const left: number = 0.12 * 0.12 - unwound * (0.12 * 0.12 - 0.076 * 0.076);
        const thinned: number = 1 - Math.sqrt(left) / 0.12;
        const told: number = pose.value.values["thinned"]!;
        assert.ok(Math.abs(told - thinned) <= 1e-4, `${told} instead of ${thinned}`);
      }
      reader.value.close();
    },
  ));
