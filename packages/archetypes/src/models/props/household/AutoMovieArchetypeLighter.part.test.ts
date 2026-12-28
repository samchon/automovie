import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLighter as Lighter } from "./AutoMovieArchetypeLighter";

test.each([
  ["J26", 0.024667, [0.025, 0.082, 0.015]],
  ["J25", 0.013, [0.022, 0.062, 0.011]],
] as const)("stands a %s lighter on its base", (model, kg, size) =>
  // The flame burns off the lighter, so it stays close here for the check of the places.
  assertObjectPart(Lighter.part({ model, flameHeight: 0.004 }), { kg, size, bare: ["wheel"] }));

test("turns the wheel of a lighter and presses its button", () =>
  readObjects({ lighter: Lighter.part() }, ({ site, port }) => {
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
