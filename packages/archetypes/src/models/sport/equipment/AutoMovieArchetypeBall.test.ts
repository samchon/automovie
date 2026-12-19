import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypePuck } from "../ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";
import { AutoMovieArchetypeOvalBall } from "./AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

/** The family that builds a spherical kind on its own. */
function sphere(
  kind: AutoMovieArchetypeSphericalBall.Kind,
): (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype> {
  return (seed) => AutoMovieArchetypeSphericalBall.create({ kind }, seed);
}

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeBall.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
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
  rugby: (seed) => AutoMovieArchetypeOvalBall.create({ kind: "rugby" }, seed),
  americanFootball: (seed) =>
    AutoMovieArchetypeOvalBall.create({ kind: "americanFootball" }, seed),
  puck: (seed) => AutoMovieArchetypePuck.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBall.KINDS,
      (kind, seed) => AutoMovieArchetypeBall.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeBall.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBall.create({ kind, ...dimensions }, 1),
    ),
    [],
  );
});
