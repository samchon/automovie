import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeConsole } from "./AutoMovieArchetypeConsole";

test("console builds a work surface before a hollow bay at each listed width", (): void =>
  readPart(AutoMovieArchetypeConsole.part({ size: "48in" }), (desk) => {
    const x = 0.5 * 48 * 0.0254;
    desk.spans([-x, 0, 0], [x, 29 * 0.0254, 34.625 * 0.0254]);
    desk.stands("top", [0, 29 * 0.0254, 24.625 * 0.0254], [0, 1, 0]);
    assert.deepEqual(desk.sites(), ["edge", "top"]);
    assert.ok(Math.abs(desk.weigh().mass - 85) <= 1e-9);
  }));

test("console accepts its author width and mass", (): void =>
  readPart(AutoMovieArchetypeConsole.part({ width: 2.1, mass: 110 }), (desk) => {
    desk.spans([-1.05, 0, 0], [1.05, 29 * 0.0254, 34.625 * 0.0254]);
    assert.ok(Math.abs(desk.weigh().mass - 110) <= 1e-9);
  }));
