import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeAppliance } from "./AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeAppliance.Kind, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  refrigerator: (seed) => AutoMovieArchetypeRefrigerator.create({}, seed),
  cooker: (seed) => AutoMovieArchetypeRange.create({}, seed),
  microwave: (seed) => AutoMovieArchetypeMicrowave.create({}, seed),
  washingMachine: (seed) => AutoMovieArchetypeWashingMachine.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeAppliance.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(AutoMovieArchetypeAppliance.create({ kind }, seed));
      const own = requireArchetypeFixture(OWN[kind](seed));
      assert.equal(measureArchetypeBody(chosen), measureArchetypeBody(own), `${kind}@${seed}`);
    }
});

test("refuses a cooker taller than its band, naming the height", (): void => {
  const { maximum } = AutoMovieArchetypeAppliance.BANDS.cooker.height!;
  const built = AutoMovieArchetypeAppliance.create({ kind: "cooker", height: maximum * 2 }, 1);
  assert.ok(!built.success);
  assert.match(JSON.stringify(built), /height/);
});
