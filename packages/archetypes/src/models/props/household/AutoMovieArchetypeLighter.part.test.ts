import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";

test.each([
  ["J26", 0.024667, [0.025, 0.082, 0.015]],
  ["J25", 0.013, [0.022, 0.062, 0.011]],
] as const)("stands a %s lighter on its base", (model, kg, size) =>
  // The flame burns off the lighter, so it stays close here for the check of the places.
  assertObjectPart(AutoMovieArchetypeLighter.part({ model, flameHeight: 0.004 }), { kg, size, bare: ["wheel"] }));

test("turns the wheel of a lighter and presses its button", () =>
  readObjects({ lighter: AutoMovieArchetypeLighter.part() }, ({ site, port }) => {
    const wheel = (value: number) => port("lighter", "joint:wheel", { wheel: value });
    assertTriple(wheel(0).at, [0, 0.0775, 0.0015], "axle");
    assertTriple(wheel(0).along, [0, -1, 0], "mark on the wheel");
    // The thumb pulls its top to the front, so its bottom goes back.
    assertTriple(wheel(90).along, [0, 0, -1], "mark after one strike");
    const pad = (value: number) => site("lighter", "valvePad", { valve: value }).at;
    assertTriple(pad(0), [0, 0.0775, -0.005625], "button");
    assertTriple(pad(0.003), [0, 0.0745, -0.005625], "pressed button");
    assertTriple(site("lighter", "flame").at, [0, 0.097, 0.0045], "flame");
    assertTriple(site("lighter", "grip").at, [0, 0.0365, 0], "hold");
  }));

test("a taller lighter separates wheel rotation, valve travel and the fixed flame", () => {
  const lighter = AutoMovieArchetypeLighter.part({
    length: 0.09, diameter: 0.02, width: 0.03, wheelDiameter: 0.012, wheelWidth: 0.01,
    buttonHeight: 0.006, buttonDepth: 0.005, buttonTravel: 0.004, flameHeight: 0.02,
    build: { wheel: 0.15, flame: 0.35, strike: 60 },
  });
  readObjects({ lighter }, ({ site, port }) => {
    for (const wheel of [0, 30, 60]) {
      const valve = wheel / 60 * 0.004;
      const axle = port("lighter", "joint:wheel", { wheel, valve });
      assertTriple(axle.at, [0, 0.084, 0.003], "wheel axle");
      const turn = wheel * Math.PI / 180;
      assertTriple(axle.along, [0, -Math.cos(turn), -Math.sin(turn)], "strike");
      assertTriple(site("lighter", "valvePad", { wheel, valve }).at, [0, 0.084 - valve, -0.0075], "pad");
      assertTriple(site("lighter", "flame", { wheel, valve }).at, [0, 0.11, 0.007], "flame");
    }
  });
  readPartPieces(lighter, (extent) => {
    assertNear(extent("body").x.size, 0.03, "body width");
    assertNear(extent("wheel").x.size, 0.01, "axle width");
  });
  readPart(lighter, (held) => held.refuses({ wheel: 61 }, { valve: 0.0041 }));
});
