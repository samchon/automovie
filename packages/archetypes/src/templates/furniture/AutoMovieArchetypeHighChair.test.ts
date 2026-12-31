import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeHighChair } from "./AutoMovieArchetypeHighChair";

test("high chair stands on four splayed legs with a seat site", (): void =>
  readPart(AutoMovieArchetypeHighChair.part(), (chair) => {
    chair.stands("seat", [0, 0.54, 0.11], [0, 1, 0]);
    assert.deepEqual(chair.sites(), ["seat"]);
    assert.ok(Math.abs(chair.weigh().mass - 7) <= 1e-9);
  }));

test("high chair adds the tray surface when requested", (): void =>
  readPart(AutoMovieArchetypeHighChair.part({ tray: true, mass: 3.6 }), (chair) => {
    chair.stands("top", [0, 0.735, 0.18], [0, 1, 0]);
    assert.deepEqual(chair.sites(), ["seat", "top"]);
  }));
