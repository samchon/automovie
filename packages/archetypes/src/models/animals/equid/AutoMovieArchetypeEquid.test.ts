import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("a saddled equid keeps its rein and stirrup frames as the head turns", () => {
  const params = { ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.saddle };
  assertArchetypeDetail(
    AutoMovieArchetypeEquid.equid("equid", { ...params, detail: "low" }, 17),
    AutoMovieArchetypeEquid.equid("equid", { ...params, detail: "high" }, 17),
    [{ head: [-30, 0, 0], leftStirrupSwing: [35] }, { head: [15, 0, 0], rightStirrupSwing: [35] }],
  );
});

// As in MuJoCo, an explicit mass factor of one keeps mass fixed when lengths double.
test("changes body size independently of its measured mass", () => {
  const { horse } = EQUID_INPUTS;
  for (const scale of [1, 2]) {
    const declaration = AutoMovieArchetypeEquid.equid("equid", {
      ...horse, id: "individual",
      withersHeight: horse.withersHeight * scale, girth: horse.girth * scale,
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(model.id, "individual");
    assert.equal(model.archetype, "equid");
    assert.ok(Math.abs(model.properties!.mass - horse.mass) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.girth! - horse.girth * scale) <= 1e-9);
  }
});

test("an independent cohort supplies the scale while explicit measurements take precedence", () => {
  const cohort = { withersHeight: 1.4, girth: 1.6, mass: 340 };
  const fixture = openPartFixture({
    stock: AutoMovieArchetypeEquid.part({}, cohort),
    taller: AutoMovieArchetypeEquid.part({ withersHeight: 1.54 }, cohort),
    stated: AutoMovieArchetypeEquid.part({ withersHeight: 1.54, girth: 1.6, massKg: 400 }, cohort),
  });
  try {
    const flank = (id: string) => fixture.port(id, "leftFlank").at[0];
    assert.ok(Math.abs(flank("taller") - 1.1 * flank("stock")) < 1e-9);
    assert.ok(Math.abs(flank("stated") - flank("stock")) < 1e-9);
    assert.ok(Math.abs(fixture.weigh("taller").mass - 340) < 1e-9);
    assert.ok(Math.abs(fixture.weigh("stated").mass - 400) < 1e-9);
    for (const id of ["stated", "taller"])
      assert.ok(Math.abs(fixture.port(id, "head").at[1] - 1.22 * 1.54) < 1e-9);
  } finally {
    fixture.close();
  }
});

test("reports independent missing physical measurements together", () => {
  const result = compiler.model.compile(AutoMovieArchetypeEquid.equid("equid", {
    ...EQUID_INPUTS.horse, withersHeight: 0, girth: 0, mass: 0,
  }));
  const faults = requireDrawnFaults(result);
  for (const field of ["withersHeight", "girth", "mass"])
    assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
});

test("only the measured mare supplies a nursing site below the barrel", () => {
  const bare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquid.equid("horse", EQUID_INPUTS.horse),
  ));
  assert.ok(!bare.model.affordances.some(({ id }) => id === "udder"));
  const mare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquid.equid("horse", EQUID_INPUTS.mare),
  ));
  const udder = mare.model.affordances.find(({ id }) => id === "udder");
  assert.ok(udder);
  const reader = requireArchetypeFixture(compiler.model.prepare(mare, {
    tables: ["extent"], sites: [],
  }));
  const trunk = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts: ["trunk"], along: { x: 0, y: 1, z: 0 },
  }));
  assert.ok(Math.abs(trunk.min - udder.frame.translation.y - EQUID_INPUTS.mare.udder.drop) <= 1e-9);
});

test("the default equid carries a removable saddle independently of its head and shoulders", () => {
  const bare = AutoMovieArchetypeEquid.part();
  const fitted = AutoMovieArchetypeEquid.part({ tack: EQUID_INPUTS.equipment.saddle });
  const equids = openPartFixture({ bare, fitted });
  try {
    assert.ok(Math.abs(equids.weigh("bare").mass - 640) < 1e-9);
    // The stated total includes the 5.4 kg saddle. It takes a share of the load.
    assert.ok(Math.abs(equids.weigh("fitted").mass - 640) < 1e-9);
    assert.ok(!equids.sites("bare").includes("leftStirrup"));
    assert.ok(equids.sites("fitted").includes("leftStirrup"));
    const shoulder = equids.port("bare", "leftForeHumerus").at;
    const other = equids.port("bare", "rightForeHumerus").at;
    assert.ok(shoulder[0] > 0 && Math.abs(shoulder[0] + other[0]) < 1e-9);
    assertTriple(other, [-shoulder[0], shoulder[1], shoulder[2]], "opposite shoulder", 1e-9);
    const lowered = { head: -20 };
    for (const id of ["bare", "fitted"]) {
      assertTriple(equids.port(id, "leftForeHumerus", lowered).at, shoulder, "fixed shoulder", 1e-9);
      const muzzle = equids.port(id, "muzzle").at;
      const moved = equids.port(id, "muzzle", lowered).at;
      assert.ok(Math.hypot(muzzle[1] - moved[1], muzzle[2] - moved[2]) > 0.01);
      if (id === "fitted") assertTriple(moved, equids.port("bare", "muzzle", lowered).at, "muzzle", 1e-9);
    }
    const left = equids.port("fitted", "leftStirrup").at;
    const right = equids.port("fitted", "rightStirrup").at;
    assertTriple(equids.port("fitted", "leftStirrup", lowered).at, left, "independent of head", 1e-9);
    const letOut = { leftStirrupLeather: 0.05 };
    assertTriple(equids.port("fitted", "rightStirrup", letOut).at, right, "other stirrup", 1e-9);
    assert.ok(Math.abs(left[1] - equids.port("fitted", "leftStirrup", letOut).at[1] - 0.05) < 1e-9);
  } finally {
    equids.close();
  }
});
