import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";

test("places symmetric saddled stirrups that swing outward and adjust along the leather", () => {
  const horse = AutoMovieArchetypeHorse.part({
    withersHeight: EQUID_INPUTS.horse.withersHeight,
    girth: EQUID_INPUTS.horse.girth,
    massKg: EQUID_INPUTS.horse.mass,
    tack: EQUID_INPUTS.equipment.saddle,
  });
  const fixture = openPartFixture({ horse });
  try {
    const sites = fixture.sites("horse");
    for (const id of ["seat", "pommel", "cantle", "leftStirrup", "rightStirrup"]) {
      assert.ok(sites.includes(id), id);
    }
    const left = fixture.port("horse", "leftStirrup").at;
    const right = fixture.port("horse", "rightStirrup").at;
    assert.ok(left[0] > 0 && Math.abs(left[0] + right[0]) <= 1e-9, "symmetric stirrups");
    assert.ok(Math.abs(left[1] - right[1]) <= 1e-9, "level stirrups");
    assert.ok(Math.abs(left[2] - right[2]) <= 1e-9, "aligned stirrups");
    const swung = fixture.port("horse", "leftStirrup", { leftStirrupSwing: 20 }).at;
    assert.ok(swung[0] > left[0] + 1e-3, "left stirrup swings outward");
    const lowered = fixture.port("horse", "leftStirrup", { leftStirrupLeather: 0.05 }).at;
    assert.ok(lowered[1] < left[1] - 0.04, "left stirrup lowers along leather");
  } finally {
    fixture.close();
  }
  assertPartDualDetail({ horse });
});

test("keeps warmblood mass, standing floor contact, and articulated ears across detail modes", () => {
  const horse = AutoMovieArchetypeHorse.part({
    withersHeight: EQUID_INPUTS.horse.withersHeight,
    girth: EQUID_INPUTS.horse.girth,
    massKg: EQUID_INPUTS.horse.mass,
  });
  const fixture = openPartFixture({ horse });
  try {
    assert.ok(Math.abs(fixture.weigh("horse").mass - EQUID_INPUTS.horse.mass) <= 1e-9);
    const extent = fixture.extent("horse");
    assert.ok(Math.abs(extent.min.y) <= 1e-6, `floor ${extent.min.y}`);
    assert.ok(extent.max.y >= EQUID_INPUTS.horse.withersHeight - 1e-6, `withers ${extent.max.y}`);
    const poll = fixture.port("horse", "poll").at;
    const saddle = fixture.port("horse", "saddle").at;
    assert.ok(poll[2] > saddle[2], "head stands ahead of saddle along +Z");
  } finally {
    fixture.close();
  }
  assertPartDualDetail({ horse });
  assertPartDetail(horse, {
    ports: ["poll", "saddle"],
    state: { leftEar: -90, rightEar: 45, head: -20 },
    label: "Horse",
  });
});
