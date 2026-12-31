import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { portSites } from "../../../internal/test/parts/portSites";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

test("lays a box cutter and stands a tape dispenser at its size and mass", () => {
  assertObjectPart(AutoMovieArchetypePackingTools.part({ kind: "boxCutter" }), {
    kg: 0.09,
    size: [0.036, 0.024, 0.16],
  });
  // The roll of 110 mm rests 12 mm over the handle of 110 mm.
  assertObjectPart(AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser" }), {
    kg: 0.55,
    size: [0.056, 0.232, 0.055 + 0.055 + 0.0002 + 0.02 + 0.0002],
    bare: ["roller"],
  });
});

test("pushes the blade out by the thumb", () =>
  readObjects({ cutter: AutoMovieArchetypePackingTools.part({ kind: "boxCutter", sliderTravel: 0.05 }) }, ({ site }) => {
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

test("leaves the stated blade channel and thumb slit and fits the two dispenser pins", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [channelHeight, slitWidth, axleDiameter, pinDiameter] of [
      [0.003, 0.008, 0.012, 0.004],
      [0.004, 0.01, 0.016, 0.006],
    ] as const) {
      const span = (params: AutoMovieArchetypePackingTools.IPartParams) => {
        const publication = requireArchetypeFixture(
          compiler.model.compile(AutoMovieArchetypePart.model("tool", AutoMovieArchetypePart.use(AutoMovieArchetypePackingTools.part(params)))),
        );
        const reader = requireArchetypeFixture(
          compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
        );
        return (name: string, axis: "x" | "y") => {
          const pieces = publication.model.parts
            .filter(({ id }) => id.includes(name))
            .map(({ id }) => id);
          assert.ok(pieces.length > 0, name);
          return archetypeExtent(reader, axis, pieces);
        };
      };
      const blade = span({ kind: "boxCutter", channelHeight, slitWidth });
      assertNear(blade("lipLeft", "y").low - blade("bottom", "y").high, channelHeight, "blade");
      assertNear(blade("lipLeft", "x").low - blade("lipRight", "x").high, slitWidth, "slit");
      const tape = span({ kind: "packingTapeDispenser", axleDiameter, pinDiameter });
      assertNear(tape("axle", "y").size, axleDiameter, "roll axle");
      assertNear(tape("pin", "y").size, pinDiameter, "roller pin");
    }
  } finally {
    compiler.close();
  }
});

test("hangs a supplied grip below the dispenser saddle", () => {
  const xyzw = [0, 0, 0, 1] as const;
  const handle = AutoMovieArchetypePart.leaf({
    element: {
      material: "wood",
      weight: { type: "measured", kg: 0.08 },
      shape: { type: "box", width: 0.025, height: 0.08, depth: 0.03 },
    },
    ports: { base: { accepts: "base", frame: { xyz: [0, -0.04, 0], xyzw } } },
    sites: { grip: { frame: { xyz: [0, 0.01, 0], xyzw }, surface: { type: "point" } } },
  });
  const tape = AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser", handle, handleLength: 0.12 });
  readObjects({ tape }, ({ site, extent }) => {
    assertTriple(site("tape", "grip").at, [0, 0.07, 0], "replacement grip");
    assertTriple(site("tape", "grip").out, [0, -1, 0], "down the handle");
    assertNear(extent("tape").min.y, 0.04, "shorter grip replaces the whole handle");
  });
});

test("spaces the cutter points across the roll and removes only the cutter for a bad count", () => {
  const compiler = new AutoMovieCompiler();
  const dispenser = (teeth: number) =>
    AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser", teeth, rollWidth: 0.05 });
  try {
    for (const teeth of [1, 5, 9]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypePart.model("dispenser", AutoMovieArchetypePart.use(dispenser(teeth)))),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }),
      );
      const points: [number, number][] = [];
      for (const { id } of publication.model.parts) {
        if (!/\bcutter\b/.test(id)) continue;
        const { positions } = requireArchetypeFixture(
          reader.read({ type: "mesh", part: id, state: {} }),
        ).mesh;
        for (let i = 0; i < positions.length; i += 3)
          points.push([positions[i]!, positions[i + 2]!]);
      }
      const front = Math.max(...points.map(([, z]) => z));
      const tips = [...new Set(points.filter(([, z]) => Math.abs(z - front) < 1e-9)
        .map(([x]) => x.toFixed(9)))].map(Number).sort((a, b) => a - b);
      assert.equal(tips.length, teeth);
      for (const [index, tip] of tips.entries())
        assertNear(tip, -0.025 + (index + 0.5) * 0.05 / teeth, "tooth centre");
    }
    for (const teeth of [0, 1.5]) {
      const result = buildPart(compiler, dispenser(teeth));
      assert.deepEqual(result.told, [["teeth", teeth]]);
      assert.ok(!result.sites.includes("cutterEdge"));
      assert.ok(result.sites.includes("tapeLead"));
      assert.ok(!result.parts.some((name) => /\bcutter\b/.test(name)));
    }
  } finally {
    compiler.close();
  }
});

test("turns the roll against the roller and thins it by the tape that leaves", () =>
  readObjects(
    { tape: AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser", rollDiameter: 0.12 }) },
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
        const part = AutoMovieArchetypePackingTools.part({
          kind: "packingTapeDispenser", rollDiameter: 2 * roll, coreDiameter: 2 * core, rollWidth: width,
        });
        const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("tape", AutoMovieArchetypePart.use(part, { detail }))));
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

test("binds the tape, hub and roller diameters to the same winding", () => {
  const tape = portSites(AutoMovieArchetypePackingTools.part({
    kind: "packingTapeDispenser", rollDiameter: { dimension: "full" },
    coreDiameter: { dimension: "hub" }, rollerDiameter: { dimension: "drive" },
  }));
  const fixture = openPartFixture({
    tape: AutoMovieArchetypePart.use(tape, {
      draw: {
        family: "winding", units: { full: "m", hub: "m", drive: "m" },
        fixed: { full: 0.12, hub: 0.06, drive: 0.03 },
      },
    }),
  });
  try {
    assertTriple(fixture.port("tape", "joint:tapeRoll", { roller: 360 }).along,
      [0, 0, 1], "one turn drives a quarter turn in reverse");
    const reader = requireArchetypeFixture(
      fixture.compiler.parts.prepare("tape", { ports: [], controls: ["unwound", "thinned"] }),
    );
    try {
      const empty = requireArchetypeFixture(reader.pose({ unwound: 1 }));
      assertNear(empty.values["thinned"]!, 0.5, "the hub is half as wide as the winding");
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});
