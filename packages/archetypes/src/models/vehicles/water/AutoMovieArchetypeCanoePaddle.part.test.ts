import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeCanoePaddle } from "./AutoMovieArchetypeCanoePaddle";

test("holds a canoe paddle by its crown and its shaft", (): void =>
  readPart(AutoMovieArchetypeCanoePaddle.part(), (paddle) => {
    assert.deepEqual(paddle.sites(), ["grip", "shaft", "shaftGrip", "tip"]);
    // It is 56 in long with a blade of 19 in, and its crown is a bar of 34 mm across the end.
    paddle.stands("base", [0, 0, 0]);
    paddle.stands("grip", [0.6942, 0, 0], [1, 0, 0]);
    paddle.stands("shaft", [0.2328, 0, 0], [0, 1, 0]);
    paddle.stands("shaftGrip", [0.0114, 0, 0], [0, 1, 0]);
    paddle.stands("tip", [-0.7112, 0, 0], [-1, 0, 0]);
    assert.ok(Math.abs(paddle.weigh().mass - 0.68) <= 1e-6);
  }));

test("moves the lower hand of a canoe paddle with the root of its blade", (): void =>
  readPart(AutoMovieArchetypeCanoePaddle.part({ length: 1.5, bladeLength: 0.5, gripSetback: 0.2 }), (paddle) => {
    paddle.stands("shaftGrip", [-0.05, 0, 0]);
    paddle.stands("tip", [-0.75, 0, 0]);
  }));

test("refuses a canoe paddle whose crown has no thickness", (): void =>
  refusePart(AutoMovieArchetypeCanoePaddle.part({ topGripDiameter: 0 }), /no volume/));
