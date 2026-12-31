import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";

test("crib declares its mattress, rails and corner grips", (): void =>
  readPart(AutoMovieArchetypeCrib.part(), (crib) => {
    const x = 14 * 0.0254;
    const z = 26.1875 * 0.0254;
    crib.stands("top", [0, 15 * 0.0254, 0], [0, 1, 0]);
    crib.stands("leftRailGrip", [x + 0.015, 35 * 0.0254 - 0.015, 0], [1, 0, 0]);
    crib.stands("frontLeftGrip", [x + 0.015, 9 * 0.0254 - 0.01, z - 0.1], [0, -1, 0]);
    assert.deepEqual(crib.sites(), [
      "frontLeftGrip", "frontRightGrip", "leftRailGrip", "rearLeftGrip",
      "rearRightGrip", "rightRailGrip", "top",
    ]);
    assert.ok(Math.abs(crib.weigh().mass - 25) <= 1e-9);
  }));

test("crib keeps the named slat count independent of mass", (): void =>
  readPart(AutoMovieArchetypeCrib.part({ sideSlats: 15, mass: 30 }), (crib) => {
    assert.ok(Math.abs(crib.weigh().mass - 30) <= 1e-9);
    assert.ok(crib.sites().includes("top"));
  }));
