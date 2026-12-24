import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const fixture = { height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016, mass: 0.22, teatMass: 0.012 } as const;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

test("tops the barrel with the teat, holds the barrel's whole length round its middle and feeds from the teat's tip", (): void => {
  for (const seed of [1, 2, 3]) {
    const { reader, model } = prepareStationery(AutoMovieArchetypeFeedingBottle.create({ location: { file: "src/models/props/container/AutoMovieArchetypeFeedingBottle.test.ts", line: 17, column: 49 },  ...fixture, height: 0.14 + 0.02 * seed }, seed));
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
  const declaration = AutoMovieArchetypeFeedingBottle.create({ location: { file: "src/models/props/container/AutoMovieArchetypeFeedingBottle.test.ts", line: 33, column: 23 },
    ...fixture, teatLength: fixture.height, teatDiameter: fixture.diameter * 2,
  });
  const result = compiler.model.compile(declaration);
  const faults = requireDrawnFaults(result);
  for (const name of ["teatLength", "teatDiameter"])
    assert.ok(faults.some(({ segments }) => segments.includes(name)), name);
});
