import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePresentationTools } from "./AutoMovieArchetypePresentationTools";

// The marker's tip and the cap's closed end stand over their stated lengths. The flat sectors of
// a lying round leave at most 0.15 mm of it.
test.each([
  ["whiteboardMarker", 0.016, [0.118, 0.018, 0.018]],
  ["whiteboardMarkerCap", 0.004, [0.03216, 0.018, 0.018]],
  ["boardEraser", 0.08, [0.14, 0.035, 0.055]],
] as const)("lays the presentation tool %s down", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypePresentationTools.part({ kind }), { kg, size, tolerance: 3e-4 }));

test("closes the marker's cap over its tip and over its other end", () => {
  const capped = (seat: "frontSeat" | "rearSeat") =>
    AutoMovieArchetypePart.assemble({
      base: "marker",
      uses: {
        marker: AutoMovieArchetypePart.use(AutoMovieArchetypePresentationTools.part({ kind: "whiteboardMarker" })),
        cap: AutoMovieArchetypePart.use(AutoMovieArchetypePresentationTools.part({ kind: "whiteboardMarkerCap" })),
      },
      joins: { on: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("marker", seat), AutoMovieArchetypePart.ref("cap", "seat")) },
      ports: { base: AutoMovieArchetypePart.ref("marker", "base") },
      sites: { grip: AutoMovieArchetypePart.ref("cap", "grip"), tip: AutoMovieArchetypePart.ref("marker", "tip") },
    });
  readObjects(
    { front: capped("frontSeat"), rear: capped("rearSeat") },
    ({ site, extent }) => {
      // The barrel runs from -47 mm to 55 mm, and the cap's middle stands 15 mm off its seat.
      for (const [id, x] of [["front", 0.07], ["rear", -0.062]] as const) {
        assertTriple(site(id, "grip").at, [x, 0.009, 0], `${id} cap`);
        const tip = site(id, "tip");
        assertTriple(tip.at, [0.063, 0.009, 0], `${id} tip`);
        assertTriple(tip.out, [1, 0, 0], `${id} tip looks along the marker`);
      }
      const { min, max } = extent("front");
      assert.ok(Math.abs(max.x - 0.08716) <= 1e-6, `the cap covers the tip up to ${max.x}`);
      assert.ok(Math.abs(min.x + 0.055) <= 1e-6, `the plug ends at ${min.x}`);
    },
  );
});

test("wipes the board with the eraser's felt", () =>
  readObjects({ eraser: AutoMovieArchetypePresentationTools.part({ kind: "boardEraser" }) }, ({ site }) => {
    const felt = site("eraser", "feltFace");
    assertTriple(felt.at, [0, 0, 0], "felt");
    assertTriple(felt.out, [0, -1, 0], "it looks down");
    assertTriple(site("eraser", "grip").at, [0, 0.02625, 0], "ridge");
  }));

test("presses the laser pointer's button and keeps its beam", () =>
  readObjects({ laser: AutoMovieArchetypePresentationTools.part({ kind: "laserPointer" }) }, ({ site, weigh, extent }) => {
    const { mass } = weigh("laser");
    assert.ok(Math.abs(mass - 0.05) <= 1e-9, `${mass} kg`);
    const { min, max } = extent("laser");
    assertTriple([min.x, min.y, min.z], [-0.065, 0, -0.007], "low corner", 1.5e-4);
    assertTriple([max.x, max.y, max.z], [0.065, 0.0155, 0.007], "high corner", 1.5e-4);
    const pressed = { thumbButton: 0.001 };
    assertTriple(site("laser", "thumbButtonPush").at, [0.026, 0.0155, 0], "button at rest");
    assertTriple(site("laser", "thumbButtonPush", pressed).at, [0.026, 0.0145, 0], "button pressed");
    // The lens fills 0.4 of the open nose's 4.2 mm.
    const beam = site("laser", "emitterAxis", pressed);
    assertTriple(beam.at, [0.06248, 0.007, 0], "lens");
    assertTriple(beam.out, [1, 0, 0], "beam");
  }));
