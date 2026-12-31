import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";

/** How far an arm that rises 20 degrees off its panel goes up and out, of its length. */
const [UP, OUT] = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)];

test("puts the ball of each read lever at the end of its arm", (): void => {
  // The length of the arm and half the length of the bore in metres, and the mass.
  for (const [lever, length, half, mass] of [
    ["63", 0.063, 0.006, 0.032],
    ["80", 0.08, 0.00725, 0.053],
    ["100", 0.1, 0.00925, 0.1],
    ["125", 0.125, 0.012, 0.216],
    ["160", 0.16, 0.015, 0.415],
  ] as const)
    readPart(AutoMovieArchetypeControl.part({ kind: "lever", lever }), (control) => {
      control.stands("knob", [0, 0.8 + UP * length, half + OUT * length], [0, 0, 1]);
      assert.ok(Math.abs(control.weigh().mass - mass) <= 1e-9);
    });
});

test("turns a lever all the way round unless its stops are stated", (): void => {
  readPart(AutoMovieArchetypeControl.part({ kind: "lever" }), (control) => {
    control.stands("knob", [0, 0.8 + 0.1 * UP, 0.00925 + 0.1 * OUT]);
    control.shifts("knob", { shaft: 90 }, [-0.1 * UP, -0.1 * UP, 0]);
    control.shifts("knob", { shaft: 540 }, [0, -0.2 * UP, 0]);
  });
  readPart(AutoMovieArchetypeControl.part({ kind: "lever", turn: 90, reverse: 30 }), (control) => {
    control.shifts("knob", { shaft: 90 }, [-0.1 * UP, -0.1 * UP, 0]);
    control.shifts("knob", { shaft: -30 }, [0.05 * UP, 0.1 * UP * (Math.sqrt(0.75) - 1), 0]);
    control.refuses({ shaft: 90.1 }, { shaft: -30.1 });
  });
});

test("turns a selector dial on its place between its stops", (): void => {
  for (const height of [0.38, 1.22])
    readPart(AutoMovieArchetypeControl.part({ kind: "dial", height }), (control) => {
      control.stands("dialFace", [0, height, 0.027], [0, 0, 1]);
      assert.ok(Math.abs(control.weigh().mass - 0.04) <= 1e-9);
      for (const sign of [-1, 1])
        assertTriple(
          control.port("dialFace", { dial: 45 * sign }).along,
          [Math.SQRT1_2, sign * Math.SQRT1_2, 0],
          `dial at ${45 * sign}`,
        );
      control.refuses({ dial: 45.1 }, { dial: -45.1 });
    });
});

test("refuses a dial whose bezel leaves nothing for its bar", (): void =>
  refusePart(AutoMovieArchetypeControl.part({ kind: "dial", build: { bezel: 1 } }), /positive/));
