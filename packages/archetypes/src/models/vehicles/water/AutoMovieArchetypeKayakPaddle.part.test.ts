import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeKayakPaddle } from "./AutoMovieArchetypeKayakPaddle";

test("lays both halves of a kayak paddle in one line", (): void =>
  readPart(AutoMovieArchetypeKayakPaddle.part(), (paddle) => {
    assert.deepEqual(paddle.sites(), [
      "leftGrip",
      "leftShaftGrip",
      "leftTip",
      "rightGrip",
      "rightShaftGrip",
      "rightTip",
    ]);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      paddle.stands(`${side}Grip`, [sign * 0.27, 0, 0], [0, 1, 0]);
      paddle.stands(`${side}ShaftGrip`, [sign * 0.3775, 0, 0], [0, 1, 0]);
      paddle.stands(`${side}Tip`, [sign * 1.2, 0, 0], [sign, 0, 0]);
    }
    assert.ok(Math.abs(paddle.weigh().mass - 1.042) <= 1e-6);
  }));

test("feathers the right half of a kayak paddle alone", (): void =>
  readPart(AutoMovieArchetypeKayakPaddle.part(), (paddle) => {
    const rest = paddle.port("rightTip").along;
    assertTriple(rest, [0, 0, 1], "blades in one plane");
    for (const [turn, along] of [[-90, -1], [90, 1]] as const) {
      const state = { feather: turn };
      paddle.shifts("rightTip", state, [0, 0, 0]);
      // About `-X`, so that a positive turn brings the far edge of the blade up.
      assertTriple(paddle.port("rightTip", state).along, [0, along, 0], `turned ${turn}`);
      assertTriple(paddle.port("leftTip", state).along, [0, 0, 1], "left blade");
      assertTriple(paddle.port("leftGrip", state).out, [0, 1, 0], "left hand");
    }
    paddle.refuses({ feather: 91 }, { feather: -91 });
  }));

test("makes a kayak paddle of any length in its band", (): void => {
  for (const length of [2.2, 2.6])
    readPart(AutoMovieArchetypeKayakPaddle.part({ length }), (paddle) => {
      paddle.stands("leftTip", [0.5 * length, 0, 0]);
      paddle.stands("leftGrip", [0.27, 0, 0]);
    });
});

test("refuses a kayak paddle that is no longer than its blades", (): void =>
  refusePart(AutoMovieArchetypeKayakPaddle.part({ length: 0.98 }), /height|length|zero|positive/i));
