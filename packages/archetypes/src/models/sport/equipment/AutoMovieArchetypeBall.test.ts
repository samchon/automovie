import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypePuck } from "../ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";
import { AutoMovieArchetypeOvalBall } from "./AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

/** The family that builds a spherical kind on its own. */
function sphere(
  kind: AutoMovieArchetypeSphericalBall.Kind,
): (seed: number) => IAutoMovieModelDeclaration {
  return (seed) => AutoMovieArchetypeSphericalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 16, column: 61 }, grip: "two-hand", kind }, seed);
}

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeBall.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  football: sphere("football"),
  futsal: sphere("futsal"),
  basketball: sphere("basketball"),
  volleyball: sphere("volleyball"),
  handball: sphere("handball"),
  tennis: sphere("tennis"),
  tableTennis: sphere("tableTennis"),
  padel: sphere("padel"),
  squash: sphere("squash"),
  baseball: sphere("baseball"),
  softball: sphere("softball"),
  golf: sphere("golf"),
  cricket: sphere("cricket"),
  bowling: sphere("bowling"),
  pool: sphere("pool"),
  fieldHockey: sphere("fieldHockey"),
  lacrosse: sphere("lacrosse"),
  rugby: (seed) => AutoMovieArchetypeOvalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 43, column: 56 }, grip: "two-hand", kind: "rugby" }, seed),
  americanFootball: (seed) =>
    AutoMovieArchetypeOvalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 45, column: 41 }, grip: "two-hand", kind: "americanFootball" }, seed),
  puck: (seed) => AutoMovieArchetypePuck.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 46, column: 51 } }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBall.KINDS,
      (kind, seed) => AutoMovieArchetypeBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 53, column: 55 }, grip: "two-hand", kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeBall.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeBall.test.ts", line: 63, column: 39 }, grip: "two-hand", kind, ...dimensions }, 1),
    ),
    [],
  );
});
