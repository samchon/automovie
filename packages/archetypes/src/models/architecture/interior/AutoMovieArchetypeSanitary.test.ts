import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { SANITARY_INPUTS } from "../../../executable/cases/internal/SANITARY_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeSanitary.Kind, (seed: number) => IAutoMovieModelDeclaration>
> = {
  washbasin: (seed) => AutoMovieArchetypeWashbasin.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 19, column: 24 },  ...SANITARY_INPUTS.washbasin }, seed),
  toilet: (seed) => AutoMovieArchetypeToilet.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 20, column: 21 },  ...SANITARY_INPUTS.toilet }, seed),
  bathtub: (seed) => AutoMovieArchetypeBathtub.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 21, column: 22 },  ...SANITARY_INPUTS.bathtub }, seed),
  shower: (seed) => AutoMovieArchetypeShower.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 22, column: 21 },  ...SANITARY_INPUTS.shower }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeSanitary.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSanitary.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 28, column: 69 },  ...SANITARY_INPUTS[kind] }, seed)));
      const own = requireArchetypeFixture(compiler.model.compile(OWN[kind](seed)));
      assert.equal(measureArchetypeBody(compiler, chosen), measureArchetypeBody(compiler, own), `${kind}@${seed}`);
    }
});

test("reports a washbasin wider than the published one, naming the width", (): void => {
  const { maximum } = AutoMovieArchetypeSanitary.BANDS.washbasin.width!;
  const built = compiler.model.compile(AutoMovieArchetypeSanitary.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 36, column: 40 },  ...SANITARY_INPUTS.washbasin, width: maximum * 2 }, 1));
  requireDrawnFaults(built);
  assert.match(JSON.stringify(built), /width/);
});

test("keeps the bath bottom below the overflow by the authored freeboard", () => {
  const bath = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeBathtub.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 43, column: 5 },  ...SANITARY_INPUTS.bathtub }, 4),
  )).model;
  const floor = bath.affordances.find(({ id }) => id === "bottom")!;
  const rim = bath.affordances.find(({ id }) => id === "rim")!;
  assert.ok(Math.abs(rim.frame.translation.y - floor.frame.translation.y - 0.28) < 1e-9);
  assert.equal(bath.dimensions.waterDepth, 0.229);
  assert.ok(Math.abs(bath.properties!.mass - 140.6) < 1e-9);
  const result = compiler.model.compile(
    AutoMovieArchetypeBathtub.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 51, column: 5 },  wellDepth: 0.229 }, 4),
  );
  assert.ok(requireDrawnFaults(result).some(({ segments }) => segments.includes("wellDepth")));
});

test("measures seat and control heights from the transfer shower floor", () => {
  const shower = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeShower.create({ location: { file: "src/models/architecture/interior/AutoMovieArchetypeSanitary.test.ts", line: 58, column: 5 },  ...SANITARY_INPUTS.shower, seat: 0.45, control: 1.1 }, 1),
  )).model;
  const y = (name: string) => shower.affordances.find(({ id }) => id === name)!.frame.translation.y;
  assert.ok(Math.abs(y("seat") - y("tray") - 0.45) < 1e-9);
  assert.ok(Math.abs(y("control") - y("tray") - 1.1) < 1e-9);
});
