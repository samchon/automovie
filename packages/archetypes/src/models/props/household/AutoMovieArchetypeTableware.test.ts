import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";

test.each([[0.24, 0.005], [0.26, 0.005], [0.24, 0.006]])(
  "a plate offers its floor and underside across its foot with rim %s and wall %s",
  (diameter, thickness): void => {
    const { model } = prepareStationery(AutoMovieArchetypeTableware.create({
      kind: "plate", model: "specimen",
      diameter, height: 0.032, foot: 0.13, thickness, mass: 0.5,
    }));
    const reach = Math.max(...stationerySite(model, "top").outline!.map(({ x }) => x));
    assert.ok(Math.abs(reach - 0.065) <= 1e-9, `floor ${reach}`);
    const under = stationerySite(model, "underside").width!;
    assert.ok(Math.abs(under - 0.13) <= 1e-9, `underside ${under}`);
  },
);

test("tableware tells of a size that its catalogued model gives already and of a model that nobody chooses", (): void => {
  const faults = (params: AutoMovieArchetypeTableware.IParams) =>
    requireDrawnFaults(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeTableware.create(params)));
  assert.ok(
    faults({ kind: "plate", model: "sidePlate", diameter: 0.25 })
      .some(({ segments }) => segments.includes("diameter")),
  );
  assert.ok(
    faults({ kind: "plate" }).some(({ reason }) => reason.includes("no selection policy")),
  );
});
