import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";

test("drawer unit builds three chest bays with independent pulls", (): void =>
  readPart(AutoMovieArchetypeDrawerUnit.part(), (chest) => {
    chest.spans([-0.375, 0, -0.225], [0.375, 0.9, 0.267]);
    chest.stands("top", [0, 0.9, 0], [0, 1, 0]);
    assert.ok(chest.sites().includes("pull1"));
    assert.ok(Math.abs(chest.weigh().mass - 35) <= 1e-9);
    chest.shifts("pull1", { drawer1: 0.1 }, [0, 0, 0.1]);
  }));

test("drawer unit switches to the filing cabinet envelope", (): void =>
  readPart(AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet" }), (cabinet) => {
    assert.ok(Math.abs(cabinet.weigh().mass - 50) <= 1e-9);
    assert.ok(cabinet.sites().includes("pull4"));
  }));
