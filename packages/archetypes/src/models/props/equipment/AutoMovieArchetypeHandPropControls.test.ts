import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeHandFan } from "./AutoMovieArchetypeHandFan";

test("places the folding fan at its authored opening and rejects excess travel", () => {
  const fan = AutoMovieArchetypeHandFan.part({ ribs: 5, openAngle: 90, stickLength: 0.11, ribWidth: 0.016 });
  readObjects({ fan }, ({ site }) => {
    const open = { spread: 90 };
    assertTriple(site("fan", "tip", open).at, [-0.23, 0.008, 0.004], "last guard");
    assertTriple(site("fan", "grip", open).at, [0.008, 0.063, 0.002], "midpoint of stick");
    const reach = 0.17 * Math.SQRT1_2;
    assertTriple(site("fan", "face", open).at, [-reach, 0.008 + reach, 0.0045], "middle blade");
    assert.throws(() => site("fan", "tip", { spread: 90.01 }));
    assertTriple(site("fan", "tip", {}).at, [0, 0.238, 0.004], "closed again");
  });
});

test("sets the depth of the paddle fan independently of its face", () => {
  for (const handleDiameter of [0.014, 0.024]) {
    const fan = AutoMovieArchetypeHandFan.part({ kind: "paddle", handleDiameter });
    readObjects({ fan }, ({ extent, site }) => {
      const { min, max } = extent("fan");
      assertNear(max.z - min.z, handleDiameter, "handle diameter");
      assertTriple(site("fan", "face").at, [0, 0.23, 0.0015], "unchanged face");
    });
  }
});

test("moves the horn and limits pin travel on a custom extinguisher head", () => {
  const head = { hornHeight: 0.032, pinPull: 0.05, tipInset: 0.012 };
  readObjects({ unit: AutoMovieArchetypeFireExtinguisher.part({ head }) }, ({ site }) => {
    assertTriple(site("unit", "nozzle").at, [0, 0.368, 0.092], "horn above shoulder");
    assertTriple(site("unit", "leverTip").at, [0, 0.411, -0.08], "inset tip");
    assertTriple(site("unit", "ring", { pin: 0.05 }).at, [0.083, 0.391, -0.01], "pin out");
    assert.throws(() => site("unit", "ring", { pin: 0.0501 }));
  });
});
