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

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeMachine.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  vendingMachine: (seed) =>
    AutoMovieArchetypeVendingMachine.create(
      { mass: MACHINE_INPUTS.vendingMachine.mass },
      seed,
    ),
  payStation: (seed) =>
    AutoMovieArchetypePayStation.create(
      { mass: MACHINE_INPUTS.payStation.mass },
      seed,
    ),
  atm: (seed) =>
    AutoMovieArchetypeAtm.create(
      { mass: MACHINE_INPUTS.atm.mass },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeMachine.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeMachine.create(
          { ...MACHINE_INPUTS[kind] },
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
      AutoMovieArchetypeMachine.create({ kind, mass: -1 }, 1),
    );
    const faults = requireDrawnFaults(faulty, `${kind}`);
    assert.ok(
      faults.some(({ segments }) => segments.includes("mass")),
      `${kind} names mass`,
    );
  }
});
