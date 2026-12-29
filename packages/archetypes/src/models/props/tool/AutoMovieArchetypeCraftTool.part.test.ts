import { test } from "vitest";

import { assertBoundPart } from "../../../internal/test/archetypes/assertBoundPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCraftTool as CraftTool } from "./AutoMovieArchetypeCraftTool";

// Each is as thick as its thickest place: the belly of a tuft, the shaft, a stop and a wire loop.
test.each([
  ["paintbrush", 0.015, [0.0092, 0.0092, 0.3]],
  ["baton", 0.02, [0.008, 0.008, 0.4]],
  ["needle", 0.0005, [0.0008, 0.0008, 0.04]],
  ["knittingNeedle", 0.01, [0.008, 0.008, 0.3]],
  ["loopTool", 0.025, [0.028, 0.012, 0.2]],
] as const)("lays a %s along its axis from its butt", (kind, kg, size) =>
  assertObjectPart(CraftTool.part({ kind }), { kg, size, foot: -size[1] / 2 }),
);

test("holds a baton by the bulb that its author asks for", () => {
  const baton = CraftTool.part({ kind: "baton", knob: 0.012, knobLength: 0.05, kg: 0.03 });
  assertObjectPart(baton, { kg: 0.03, size: [0.024, 0.024, 0.4], foot: -0.012 });
});

test("gives the hairs of a brush way to either side while its handle stays", () =>
  readObjects({ brush: CraftTool.part({ give: 0.011 }) }, ({ site }) => {
    // Half of the tuft's 22 mm aside is a lean of 30 degrees at the ferrule.
    for (const lean of [-30, 30]) {
      const aside: number = -Math.sign(lean) * 0.011;
      assertTriple(
        site("brush", "tip", { lean }).at,
        [0, aside, 0.278 + 0.011 * Math.sqrt(3)],
        `tip at ${lean}`,
      );
      assertTriple(site("brush", "grip", { lean }).at, [0, 0, 0.06], "grip");
    }
    assertTriple(site("brush", "tip").out, [0, 0, 1], "way that the hairs point");
  }));

test("threads a needle behind its shaft and catches a stitch behind the point", () =>
  readObjects(
    { needle: CraftTool.part({ kind: "needle" }), knit: CraftTool.part({ kind: "knittingNeedle" }) },
    ({ site }) => {
      assertTriple(site("needle", "eye").at, [0, 0, 0.0014], "eye");
      assertTriple(site("needle", "tip").at, [0, 0, 0.04], "needle's tip");
      assertTriple(site("knit", "stitch").at, [0, 0.0025, 0.28], "stitch");
    },
  ));

test("a loop and an eye take their own sizes on a brush shaft", () => {
  const form = { name: "threading loop", material: "wood", end: "loop", butt: "eye" } as const;
  const tool = (eye: CraftTool.PartMeasure) => CraftTool.part({
    form, eye, loop: 0.018, wire: 0.002, kg: 0.04,
  });
  assertBoundPart("m", 0.014, tool, {
    mass: 0.04,
    sites: {
      eye: { at: [0, 0, 0.011], out: [0, 1, 0] },
      tip: { at: [0, 0, 0.3], out: [0, 1, 0] },
    },
  });
  assertObjectPart(tool(0.014), { kg: 0.04, foot: -0.004, size: [0.04, 0.008, 0.3] });
  refusePart(CraftTool.part({ form, eye: 0.014, loop: 0.018 }), /wire/i);
});

test("a tuft on a loop-tool shaft weighs its two frusta at the stated density", () => {
  const brush = (density: number) => CraftTool.part({
    kind: "loopTool",
    form: { name: "short brush", end: "hairs", butt: "plain", material: "wood", density },
    radius: 0.003, ferrule: 0.014, tipLength: 0.03, tipRadius: 0.002,
    belly: 0.007, bellyHeight: 0.012, give: 0.015,
  });
  readObjects({ light: brush(300), dense: brush(700) }, ({ weigh, site }) => {
    // Millimetres to cubic metres. A change in density affects only the tuft.
    const volume = Math.PI / 3 * (12 * (9 + 21 + 49) + 18 * (49 + 14 + 4)) * 1e-9;
    assertRoundMass(weigh("dense").mass - weigh("light").mass, 400 * volume);
    for (const id of ["light", "dense"]) {
      assertTriple(site(id, "tip", { lean: 30 }).at, [0, -0.015, 0.17 + 0.015 * Math.sqrt(3)], id);
      assertTriple(site(id, "grip", { lean: 30 }).at, [0, 0, 0.06], "unchanged shaft");
    }
  });
});
