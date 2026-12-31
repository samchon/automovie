import assert from "node:assert/strict";
import { test } from "vitest";

import { FIELD_IMPLEMENTS_WORM } from "../../internal/templates/props-equipment/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";

test("stands a 6-pdr worm on its iron coil at published length and mass", () => {
  const part = AutoMovieArchetypeStageWorm.part();
  assertObjectPart(part, {
    kg: FIELD_IMPLEMENTS_WORM.mass,
    foot: 0,
    size: [undefined, FIELD_IMPLEMENTS_WORM.length, undefined],
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places face downward at the coil origin and grip on the ash staff", () => {
  const length = FIELD_IMPLEMENTS_WORM.length;
  const iron = FIELD_IMPLEMENTS_WORM.iron;
  return readObjects({ worm: AutoMovieArchetypeStageWorm.part() }, ({ site }) => {
    assertTriple(site("worm", "face").at, [0, 0, 0], "face");
    assertTriple(site("worm", "face").out, [0, -1, 0], "face out");
    assertTriple(site("worm", "grip").at, [0, iron + 0.5 * (length - iron), 0], "grip");
  });
});

test("replaces the socket and the iron share without reweighing the staff", () => {
  const ironMass = 0.6;
  const iron = AutoMovieArchetypeStageWorm.part({ ironMass });
  const socket = AutoMovieArchetypeStageWorm.part({ neckDiameter: 0.014, socketDiameter: 0.04, ironMass, kg: 1.4 });
  readObjects({ iron, socket }, ({ weigh, site }) => {
    const staff = FIELD_IMPLEMENTS_WORM.mass - FIELD_IMPLEMENTS_WORM.wormMass;
    assert.ok(Math.abs(weigh("iron").mass - staff - ironMass) < 1e-9);
    assert.ok(Math.abs(weigh("socket").mass - 1.4) < 1e-9);
    assertTriple(site("socket", "grip").at, site("iron", "grip").at, "same staff");
  });
});
