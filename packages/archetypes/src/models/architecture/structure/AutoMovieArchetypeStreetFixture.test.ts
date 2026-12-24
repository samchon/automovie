import { STREET_INPUTS } from "../../../executable/cases/internal/STREET_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureArchetypeBody } from "../../../executable/cases/internal/measureArchetypeBody";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeStreetFixture } from "./AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";
import { requireStatedFaults } from "../../../executable/cases/internal/requireStatedFaults";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<AutoMovieArchetypeStreetFixture.Kind, (seed: number) => IAutoMovieModelDeclaration>
> = {
  trafficCone: (seed) => AutoMovieArchetypeTrafficCone.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 20, column: 26 },  ...STREET_INPUTS.trafficCone }, seed),
  bollard: (seed) => AutoMovieArchetypeBollard.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 21, column: 22 }, }, seed),
  hydrant: (seed) => AutoMovieArchetypeFireHydrant.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 22, column: 22 },  ...STREET_INPUTS.hydrant }, seed),
  lampPost: (seed) => AutoMovieArchetypeLampPost.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 23, column: 23 },  ...STREET_INPUTS.lampPost }, seed),
  signPost: (seed) => AutoMovieArchetypeSignPost.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 24, column: 23 },  ...STREET_INPUTS.signPost }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeStreetFixture.KINDS)
    for (const seed of [1, 7]) {
      const chosen = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStreetFixture.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 30, column: 69 },  kind, ...STREET_INPUTS[kind] }, seed)));
      const own = requireArchetypeFixture(compiler.model.compile(OWN[kind](seed)));
      assert.equal(measureArchetypeBody(compiler, chosen), measureArchetypeBody(compiler, own), `${kind}@${seed}`);
    }
});

/** A bollard of a stated height. */
const bollard = (height: number) =>
  compiler.model.compile(AutoMovieArchetypeStreetFixture.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeStreetFixture.test.ts", line: 38, column: 26 },  kind: "bollard", height }, 1));

test("builds a bollard as tall as its author says and reports one without height", (): void => {
  assert.equal(requireArchetypeFixture(bollard(1.8)).model.dimensions.height, 1.8);
  const flat = bollard(0);
  const faults = requireStatedFaults(flat);
  assert.deepEqual(faults.map(({ segments }) => segments.at(-1)), ["height"]);
});
