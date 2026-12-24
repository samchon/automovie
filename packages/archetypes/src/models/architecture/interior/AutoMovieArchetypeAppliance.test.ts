import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeAppliance } from "./AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeAppliance.Kind, (seed: number) => IAutoMovieModelDeclaration>
> = {
  refrigerator: (seed) => AutoMovieArchetypeRefrigerator.create({ }, seed),
  cooker: (seed) => AutoMovieArchetypeRange.create({ }, seed),
  microwave: (seed) => AutoMovieArchetypeMicrowave.create({ }, seed),
  washingMachine: (seed) => AutoMovieArchetypeWashingMachine.create({ }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeAppliance.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeAppliance.create({ kind }, seed)));
      const own = requireArchetypeFixture(compiler.model.compile(OWN[kind](seed)));
      assert.equal(measureArchetypeBody(compiler, chosen), measureArchetypeBody(compiler, own), `${kind}@${seed}`);
    }
});

test("names each kind's own family in the producer table", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeAppliance;
  assert.equal(PRODUCERS.refrigerator, AutoMovieArchetypeRefrigerator.create);
  assert.equal(PRODUCERS.cooker, AutoMovieArchetypeRange.create);
  assert.equal(PRODUCERS.microwave, AutoMovieArchetypeMicrowave.create);
  assert.equal(PRODUCERS.washingMachine, AutoMovieArchetypeWashingMachine.create);
});

test("reports a cooker taller than its band, naming the height", (): void => {
  const { maximum } = AutoMovieArchetypeAppliance.BANDS.cooker.height!;
  const built = compiler.model.compile(AutoMovieArchetypeAppliance.create({ kind: "cooker", height: maximum * 2 }, 1));
  requireDrawnFaults(built);
  assert.match(JSON.stringify(built), /height/);
});
