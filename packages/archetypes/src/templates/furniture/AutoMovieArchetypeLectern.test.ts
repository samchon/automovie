import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeLectern } from "./AutoMovieArchetypeLectern";

test("lectern slopes its reading surface toward the speaker", (): void =>
  readPart(AutoMovieArchetypeLectern.part(), (lectern) => {
    const radian = Math.PI / 180;
    const angle = 15 * radian;
    const depth = 15.75 * 0.0254;
    const height = 46 * 0.0254;
    lectern.stands("top", [0, height - 0.5 * depth * Math.sin(angle), 0.02 * Math.sin(angle)], [0, Math.cos(angle), Math.sin(angle)]);
    lectern.stands("face", [0, height - depth * Math.sin(angle), 0.5 * depth * Math.cos(angle) + 0.02 * Math.sin(angle)], [0, Math.cos(angle), Math.sin(angle)]);
    assert.deepEqual(lectern.sites(), ["face", "top"]);
    assert.ok(Math.abs(lectern.weigh().mass - 22.5) <= 1e-9);
  }));

test("lectern uses authored slope and mass", (): void =>
  readPart(AutoMovieArchetypeLectern.part({ height: 1.1, slope: 0, mass: 30 }), (lectern) => {
    lectern.stands("top", [0, 1.1, 0], [0, 1, 0]);
    assert.ok(Math.abs(lectern.weigh().mass - 30) <= 1e-9);
  }));
