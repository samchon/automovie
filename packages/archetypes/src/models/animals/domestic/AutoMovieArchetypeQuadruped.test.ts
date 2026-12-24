import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { QUADRUPED_INPUTS } from "../../../executable/cases/internal/QUADRUPED_INPUTS";
import { AutoMovieArchetypeHorse } from "../equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equine/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const OWN = {
  horse: (seed: number) => AutoMovieArchetypeHorse.create(QUADRUPED_INPUTS.horse, seed),
  pony: (seed: number) => AutoMovieArchetypePony.create(QUADRUPED_INPUTS.pony, seed),
  donkey: (seed: number) => AutoMovieArchetypeDonkey.create(QUADRUPED_INPUTS.donkey, seed),
  mule: (seed: number) => AutoMovieArchetypeMule.create(QUADRUPED_INPUTS.mule, seed),
  dog: (seed: number) => AutoMovieArchetypeDog.create(QUADRUPED_INPUTS.dog, seed),
  cat: (seed: number) => AutoMovieArchetypeCat.create(QUADRUPED_INPUTS.cat, seed),
  ox: (seed: number) => AutoMovieArchetypeOx.create(QUADRUPED_INPUTS.ox, seed),
  camel: (seed: number) => AutoMovieArchetypeCamel.create(QUADRUPED_INPUTS.camel, seed),
  deer: (seed: number) => AutoMovieArchetypeDeer.create(QUADRUPED_INPUTS.deer, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeQuadruped.KINDS,
      (kind, seed) => AutoMovieArchetypeQuadruped.create(QUADRUPED_INPUTS[kind], seed),
      OWN,
    ),
    [],
  );
});

test("reports an undocumented kind, offering the documented kinds", (): void => {
  const input = { ...QUADRUPED_INPUTS.dog };
  Reflect.set(input, "kind", "zebra");
  const result = compiler.model.compile(AutoMovieArchetypeQuadruped.create(input, 1));
  const faults = requireDrawnFaults(result);
  const issue = faults.find(({ segments }) => segments.includes("kind"));
  assert.equal(issue?.value, "zebra");
  assert.deepEqual(issue?.feasible, {
    kind: "alternatives", values: [...AutoMovieArchetypeQuadruped.KINDS].sort(),
  });
});
