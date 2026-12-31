import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeConsole } from "./AutoMovieArchetypeConsole";

const INCH = 0.0254;

test("stands each listed console with its work surface before the bay", (): void => {
  for (const [size, width] of [
    ["48in", 48],
    [undefined, 60],
    ["72in", 72],
  ] as const)
    readPart(AutoMovieArchetypeConsole.part({ size }), (desk) => {
      const x = 0.5 * width * INCH;
      desk.spans([-x, 0, 0], [x, 29 * INCH, 34.625 * INCH]);
      // The surface is the front 20 in of the depth.
      desk.stands("top", [0, 29 * INCH, 24.625 * INCH], [0, 1, 0]);
      desk.stands("edge", [0, 29 * INCH, 34.625 * INCH]);
      assert.deepEqual(desk.sites(), ["edge", "top"]);
      assert.ok(Math.abs(desk.weigh().mass - 85) <= 1e-9);
    });
});

test("builds a console to its author's own width and mass", (): void => {
  readPart(AutoMovieArchetypeConsole.part({ width: 2.1, mass: 110 }), (desk) => {
    desk.spans([-1.05, 0, 0], [1.05, 29 * INCH, 34.625 * INCH]);
    assert.ok(Math.abs(desk.weigh().mass - 110) <= 1e-9);
  });
  // A surface as deep as the whole console leaves no bay.
  refusePart(AutoMovieArchetypeConsole.part({ reach: 34.625 * INCH }), /positive/);
});

test("exposes console fit constraints and accepts specimen sizing", (): void => {
  const custom = AutoMovieArchetypeConsole.part({ size: "specimen", width: 2.1, reach: 0.9 });
  assert.equal(custom.draw?.constraints?.length, 2);
  refusePart(custom, /The bay behind the work surface is hollow\./);
});
