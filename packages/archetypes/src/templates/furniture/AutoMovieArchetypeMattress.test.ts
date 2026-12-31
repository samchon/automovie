import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";

test("mattress declares both catalogue widths and their sitting surfaces", (): void =>
  readPart(AutoMovieArchetypeMattress.part(), (mattress) => {
    mattress.spans([-0.45, 0, -0.95], [0.45, 0.2, 0.95]);
    mattress.stands("top", [0, 0.2, 0], [0, 1, 0]);
    mattress.stands("leftSide", [0.45, 0.2, 0], [0, 1, 0]);
    assert.deepEqual(mattress.sites(), ["leftSide", "rightSide", "top"]);
    assert.ok(Math.abs(mattress.weigh().mass - 20) <= 1e-9);
  }));

test("mattress adds a foot lift hinge with hands on the foot edge", (): void =>
  readPart(AutoMovieArchetypeMattress.part({ footLift: 0.38 }), (mattress) => {
    mattress.stands("frontLeftGrip", [0.2, 0, 0.9], [0, -1, 0]);
    assert.ok(mattress.sites().includes("frontRightGrip"));
    assert.ok(Math.abs(mattress.weigh().mass - 20) <= 1e-9);
  }));
