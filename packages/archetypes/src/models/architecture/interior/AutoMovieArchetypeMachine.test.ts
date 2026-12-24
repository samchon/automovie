import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindFaults } from "../../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { MACHINE_INPUTS } from "../../../executable/cases/internal/MACHINE_INPUTS";
import { AutoMovieArchetypeAtm } from "../structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "../structure/AutoMovieArchetypePayStation";
import { AutoMovieArchetypeMachine } from "./AutoMovieArchetypeMachine";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const location = {
  file: "src/models/architecture/interior/AutoMovieArchetypeMachine.test.ts",
  line: 14,
  column: 18,
} as const;

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeMachine.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  vendingMachine: (seed) =>
    AutoMovieArchetypeVendingMachine.create(
      { location, mass: MACHINE_INPUTS.vendingMachine.mass },
      seed,
    ),
  payStation: (seed) =>
    AutoMovieArchetypePayStation.create(
      { location, mass: MACHINE_INPUTS.payStation.mass },
      seed,
    ),
  atm: (seed) =>
    AutoMovieArchetypeAtm.create(
      { location, mass: MACHINE_INPUTS.atm.mass },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeMachine.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeMachine.create(
          { location, ...MACHINE_INPUTS[kind] },
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("names each kind's own family in the producer table", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeMachine;
  assert.equal(PRODUCERS.vendingMachine, AutoMovieArchetypeVendingMachine.create);
  assert.equal(PRODUCERS.payStation, AutoMovieArchetypePayStation.create);
  assert.equal(PRODUCERS.atm, AutoMovieArchetypeAtm.create);
});

test("reports every kind's banded dimension at twice its maximum and nonpositive mass", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(
      AutoMovieArchetypeMachine.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeMachine.create(
          {
            location,
            ...MACHINE_INPUTS[kind],
            ...dimensions,
          } as AutoMovieArchetypeMachine.IParams,
          1,
        ),
    ),
    [],
  );
  for (const kind of AutoMovieArchetypeMachine.KINDS) {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeMachine.create({ location, kind, mass: -1 }, 1),
    );
    const faults = requireDrawnFaults(faulty, `${kind}`);
    assert.ok(
      faults.some(({ segments }) => segments.includes("mass")),
      `${kind} names mass`,
    );
  }
});
