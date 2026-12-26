import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const fixture = { height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016, mass: 0.22, teatMass: 0.012 } as const;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

test("tops the barrel with the teat, holds the barrel's whole length round its middle and feeds from the teat's tip", (): void => {
  for (const seed of [1, 2, 3]) {
    const { reader, model } = prepareStationery(AutoMovieArchetypeFeedingBottle.create({ ...fixture, height: 0.14 + 0.02 * seed }, seed));
    // A hollow part is built of several pieces, each with its own mass.
    const weight = (name: string): number =>
      model.parts.filter((part) => part.name === name).reduce((sum, { id }) => sum + model.masses[id]!, 0);
    near(weight("teat"), fixture.teatMass, "weighed teat");
    near(weight("barrel"), fixture.mass - fixture.teatMass, "loaded barrel");
    const barrel = archetypeExtent(reader, "y", ["barrel"]);
    const teat = archetypeExtent(reader, "y", ["teat"]);
    near(barrel.low, 0, `${seed} barrel on the table`);
    near(teat.low, barrel.high, `${seed} teat on the barrel`);
    const grip = stationerySite(model, "grip");
    near(grip.frame.translation.y, (barrel.low + barrel.high) / 2, `${seed} grip at the barrel's middle`);
    near(grip.length!, barrel.size, `${seed} grip along the barrel`);
    near(grip.aperture!, archetypeExtent(reader, "x", ["barrel"]).size, `${seed} grip round the barrel`);
    near(stationerySite(model, "teat").frame.translation.y, teat.high, `${seed} feeds from the tip`);
  }
});

test("reports a missing barrel and a teat too wide for its support", () => {
  const declaration = AutoMovieArchetypeFeedingBottle.create({
    ...fixture, teatLength: fixture.height, teatDiameter: fixture.diameter * 2,
  });
  const result = compiler.model.compile(declaration);
  const faults = requireDrawnFaults(result);
  for (const name of ["teatLength", "teatDiameter"])
    assert.ok(faults.some(({ segments }) => segments.includes(name)), name);
});

for (const params of [
  fixture,
  { ...fixture, height: 0.23, diameter: 0.075, milk: { level: 0.6, mass: 0.12 } },
] as const)
  test(`high detail rounds the ${params.diameter} m barrel below its hollow`, () => {
    const create = AutoMovieArchetypeFeedingBottle.create;
    const low = create({ ...params, detail: "low" }, 29);
    const high = create({ ...params, detail: "high" }, 29);
    assert.deepEqual(create(params, 29), low);
    assertArchetypeDetail(low, high);
    const { model, site } = prepareArchetype(high);
    const heel = model.parts.find(({ name }) => name === "barrel")!;
    assert.ok(heel.geometry.type === "mesh");
    const p = heel.geometry.mesh.positions;
    let base = 0;
    let rim = 0;
    for (let i = 0; i < p.length; i += 3) {
      if (Math.abs(p[i + 1]!) <= 1e-12) base = Math.max(base, p[i]!);
      rim = Math.max(rim, p[i]!);
    }
    assert.ok(base > 0 && base < rim);
    near(2 * rim, params.diameter, "heel meets barrel");
    near(site("teat").y, params.height, "tip height");
  });
