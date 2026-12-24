import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const { PRODUCERS } = AutoMovieArchetypeDevice;

/** The producer the table names for each kind. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeDevice.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  phone: (seed) => PRODUCERS.phone({ }, seed),
  camera: (seed) => PRODUCERS.camera({ }, seed),
  remote: (seed) => PRODUCERS.remote({ }, seed),
  tablet: (seed) => PRODUCERS.tablet({ }, seed),
  walkieTalkie: (seed) => PRODUCERS.walkieTalkie({ }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeDevice.KINDS,
      (kind, seed) => AutoMovieArchetypeDevice.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("reports each device dimension at twice the maximum of its catalogue", () => {
  for (const kind of AutoMovieArchetypeDevice.KINDS) {
    const rows = Object.values(AutoMovieArchetypeDevice.MODELS[kind]!);
    for (const name of ["width", "height", "thickness", "mass", "depth"] as const) {
      if (name === "depth" && kind !== "camera") continue;
      const maximum = Math.max(...rows.map((row) => row[name]!));
      const declaration = AutoMovieArchetypeDevice.create({ kind }, 1);
      const result = compiler.model.compile({
        ...declaration,
        draw: { ...declaration.draw, fixed: { [name]: maximum * 2 } },
      });
      assert.ok(requireDrawnFaults(result).some(({ segments }) => segments.includes(name)), name);
    }
  }
});
