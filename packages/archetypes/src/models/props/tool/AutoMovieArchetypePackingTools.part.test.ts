import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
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

for (const detail of ["low", "high"] as const)
  test(`the ${detail} winding empties onto its fixed hub and the strip follows its outer wall`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [roll, core, width] of [[0.055, 0.038, 0.048], [0.09, 0.045, 0.05]] as const) {
        const part = PackingTools.part({
          kind: "packingTapeDispenser", rollDiameter: 2 * roll, coreDiameter: 2 * core, rollWidth: width,
        });
        const model = requireArchetypeFixture(compiler.model.compile(A.model("tape", A.use(part, { detail }))));
        const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
        const pieces = model.model.parts.filter(({ id }) => /\b(roll|hub|run)\b/.test(id));
        // The 110 mm handle and 12 mm saddle and clearance stand under the full roll.
        const axis = 0.122 + roll;
        for (const unwound of [0, 0.3, 0.5, 1, 0]) {
          const state = { unwound: [unwound] };
          const answers = reader.batch(pieces.map(({ id }) => ({ type: "mesh" as const, part: id, state })));
          let bore = Infinity;
          let outside = 0;
          let hub = 0;
          let from = Infinity;
          let to = -Infinity;
          let strip = Infinity;
          let foot = Infinity;
          for (const [index, answer] of answers.entries()) {
            const { mesh } = requireArchetypeFixture(answer);
            const { id } = pieces[index]!;
            for (let i = 0; i < mesh.positions.length; i += 3) {
              const x = mesh.positions[i]!;
              const y = mesh.positions[i + 1]! - axis;
              const z = mesh.positions[i + 2]!;
              if (/\brun\b/.test(id)) {
                if (Math.abs(y) < 1e-9) strip = Math.min(strip, z);
                if (Math.abs(y + 0.035) < 1e-9) foot = Math.min(foot, z);
              } else if (/\bhub\b/.test(id)) hub = Math.max(hub, Math.hypot(y, z));
              else {
                const radius = Math.hypot(y, z);
                bore = Math.min(bore, radius);
                outside = Math.max(outside, radius);
                from = Math.min(from, x);
                to = Math.max(to, x);
              }
            }
          }
          assertTriple([from, to, bore], [-width / 2, width / 2, core], "winding", 1e-9);
          assertNear(hub, core, "hub radius");
          assertNear(strip, outside, "strip at the winding");
          assertNear(foot, roll, "strip at the roller");
          if (unwound === 1) assertNear(outside, core, "no tape left on the hub");
          else if (unwound === 0) assertNear(outside, roll, "full roll");
          else {
            const expected = Math.sqrt(roll ** 2 - unwound * (roll ** 2 - core ** 2));
            assert.ok(Math.abs(outside - expected) <= 1e-4 * roll, `outer radius at ${unwound}`);
          }
        }
      }
    } finally {
      compiler.close();
    }
  });
