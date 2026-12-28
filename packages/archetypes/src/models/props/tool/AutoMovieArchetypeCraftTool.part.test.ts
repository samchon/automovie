import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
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
