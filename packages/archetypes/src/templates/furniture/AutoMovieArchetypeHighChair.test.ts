import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeHighChair } from "./AutoMovieArchetypeHighChair";

test("stands a high chair on its splayed legs", (): void =>
  readPart(AutoMovieArchetypeHighChair.part(), (chair) => {
    chair.spans([-0.28, 0, -0.295], [0.28, 0.9, 0.295]);
    chair.stands("seat", [0, 0.54, 0.11], [0, 1, 0]);
    assert.ok(Math.abs(chair.weigh().mass - 7) <= 1e-9);
    assert.deepEqual(chair.sites(), ["seat"]);
  }));

test("lays a tray over the sides of a high chair", (): void =>
  readPart(AutoMovieArchetypeHighChair.part({ tray: true, mass: 3.6 }), (chair) => {
    // It begins 14 cm before the back, which stands at -11 cm, and is 30 cm deep.
    chair.stands("top", [0, 0.735, 0.18], [0, 1, 0]);
    chair.stands("seat", [0, 0.54, 0.11]);
    assert.ok(Math.abs(chair.weigh().mass - 3.6) <= 1e-9);
    assert.deepEqual(chair.sites(), ["seat", "top"]);
  }));

test("refuses a high chair whose sides have no height", (): void =>
  refusePart(AutoMovieArchetypeHighChair.part({ sideHeight: -0.02 }), /positive/));
