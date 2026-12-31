import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";

// The maker states width, depth and height; the mass is one estimate for all three.
test.each([
  ["smorling", [0.36, 0.03, 0.2]],
  ["grilltider", [0.4, 0.02, 0.3]],
  ["smula", [0.52, 0.03, 0.35]],
] as const)("lays the serving tray %s at its size and mass", (model, size) =>
  assertObjectPart(AutoMovieArchetypeServingTray.part({ model }), { kg: 0.7, size }),
);

test("carries a serving tray by both ends or on a flat hand", () =>
  readObjects({ tray: AutoMovieArchetypeServingTray.part() }, ({ site }) => {
    for (const [name, side] of [
      ["leftGrip", 1],
      ["rightGrip", -1],
    ] as const) {
      const { at, out, along } = site("tray", name);
      assertTriple(at, [side * 0.18, 0.015, 0], name);
      assertTriple(out, [side, 0, 0], `${name} looks out`);
      assertTriple(along, [0, 0, 1], `${name} along the end`);
    }
    assertTriple(site("tray", "push").out, [0, -1, 0], "underside");
    assertTriple(site("tray", "rest").at, [0, 0.012, 0], "a glass on the floor");
  }));

test("weighs an author's own serving tray by its boards", () =>
  readObjects(
    { own: AutoMovieArchetypeServingTray.part({ width: 0.3, depth: 0.2, height: 0.04, wall: 0.01 }) },
    ({ weigh }) => {
      const kg: number = 800 * (0.3 * 0.2 * 0.04 - 0.28 * 0.18 * 0.03);
      assert.ok(Math.abs(weigh("own").mass - kg) <= 1e-9);
    },
  ));
