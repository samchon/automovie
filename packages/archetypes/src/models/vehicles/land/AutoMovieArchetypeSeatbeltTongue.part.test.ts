import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSeatbeltTongue } from "./AutoMovieArchetypeSeatbeltTongue";

test("lays the slot of a belt tongue over its grip and its blade below", (): void =>
  readPart(AutoMovieArchetypeSeatbeltTongue.part(), (tongue) => {
    // The blade is 20 mm long, and the slot lies between ribs of 4 mm over a grip of 22 mm.
    tongue.spans([-0.03, -0.02, -0.006], [0.03, 0.036, 0.006]);
    tongue.stands("tip", [0, 0, 0], [0, 1, 0]);
    tongue.stands("mouth", [0, 0.029, 0], [0, 0, 1]);
    tongue.stands("grip", [0, 0.011, 0], [0, 0, 1]);
    assert.deepEqual(tongue.sites(), ["grip", "mouth", "tip"]);
    assert.ok(Math.abs(tongue.weigh().mass - 0.05) <= 1e-9);
  }));

test("moves the slot of a belt tongue with the height of its grip", (): void =>
  readPart(AutoMovieArchetypeSeatbeltTongue.part({ gripHeight: 0.03 }), (tongue) => {
    tongue.stands("mouth", [0, 0.037, 0]);
    tongue.stands("tip", [0, 0, 0]);
  }));

test("refuses a belt tongue whose grip has no thickness", (): void =>
  refusePart(AutoMovieArchetypeSeatbeltTongue.part({ gripThickness: 0 }), /positive/));
