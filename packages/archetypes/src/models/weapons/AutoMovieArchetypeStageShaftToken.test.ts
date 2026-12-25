import { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageShaftToken } from "./AutoMovieArchetypeStageShaftToken";

type ArrowParams = Extract<
  AutoMovieArchetypeStageShaftToken.IParams,
  { kind: "arrow" }
>;

function build(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageShaftToken.Affordance,
    AutoMovieArchetypeStageShaftToken.Dimension
  >,
) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

const arrow = (params: Omit<ArrowParams, "kind">, seed: number) =>
  AutoMovieArchetypeStageShaftToken.create({ ...params, kind: "arrow" }, seed);

test("seats an arrow's nock at the origin, centres the shaft grip and puts the tip at the length", (): void => {
  const specs: readonly Omit<ArrowParams, "kind">[] = [
    { model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
    { model: "az472", diameter: 0.012, pinch: 0.03, dragCoefficient: 1.5 },
  ];
  for (const params of specs)
    for (const seed of [1, 2, 3]) {
      const built = build(arrow(params, seed));
      const { model } = built;
      const length: number = model.dimensions.length!;
      const site = (id: AutoMovieArchetypeStageShaftToken.Affordance) =>
        model.affordances.find((contact) => contact.id === id)!;
      const height = (
        id: AutoMovieArchetypeStageShaftToken.Affordance,
      ): number => site(id).frame.translation.y;
      const label: string = `${params.model}@${seed}`;
      assert.ok(Math.abs(height("nock")) <= 1e-9, label);
      assert.ok(Math.abs(height("shaft") - length / 2) <= 1e-9, label);
      assert.ok(Math.abs(height("tip") - length) <= 1e-9, label);
      assert.ok(Math.abs(height("nockGrip") - 0.03) <= 1e-9, label);
      // The shaft grip closes round the shaft's measured diameter.
      const across: number = archetypeExtent(built.reader, "x").size;
      assert.ok(Math.abs(site("shaft").aperture! - across) <= 1e-9, label);
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
});

test("weighs the read arrows and gives a circular drag area only where a drag coefficient is stated", (): void => {
  // Aston and Spencer: the Westminster Abbey arrow 50 g, Mary Rose AZ472/19 62.5 g.
  const westminster = build(
    arrow({ model: "westminster", pinch: 0.03, dragCoefficient: 1.5 }, 1),
  );
  assert.ok(Math.abs(westminster.model.properties!.mass - PROJECTILE_MODELS.arrow.westminster.mass) <= 1e-12);
  const drag = westminster.model.drag;
  assert.ok(drag !== null);
  assert.equal(drag.coefficient, 1.5);
  const span = archetypeExtent(westminster.reader, "x");
  assert.ok(
    Math.abs(drag.area - (Math.PI * span.size * span.size) / 4) <= 1e-12,
  );

  const az472 = build(
    arrow({ model: "az472", diameter: 0.012, pinch: 0.03 }, 2),
  );
  assert.ok(Math.abs(az472.model.properties!.mass - PROJECTILE_MODELS.arrow.az472.mass) <= 1e-12);
  assert.equal(az472.model.drag, null);
});

test("takes a stated length outside the read arrows' range", (): void => {
  for (const length of [0.5, 1.2]) {
    const { model } = build(
      arrow({ model: "westminster", length, pinch: 0.03 }, 1),
    );
    const tip = model.affordances.find(({ id }) => id === "tip")!;
    assert.ok(Math.abs(tip.frame.translation.y - length) <= 1e-9, `${length}`);
  }
});

test("reports missing arrow measurements, an invalid pinch or drag, and an unknown arrow", (): void => {
  const cases: readonly [string, Omit<ArrowParams, "kind">][] = [
    ["missing az472 diameter", { model: "az472", length: 0.78, pinch: 0.03 }],
    ["missing pinch", { model: "westminster", length: 0.78 }],
    ["pinch past shaft", { model: "westminster", length: 0.78, pinch: 0.6 }],
    ["non-positive drag", { model: "westminster", length: 0.78, pinch: 0.03, dragCoefficient: 0 }],
    ["unknown arrow", { model: "broadhead" as "westminster", length: 0.78, pinch: 0.03 }],
  ];
  for (const [label, params] of cases)
    requireDrawnFaults(compiler.model.compile(arrow(params, 1)), label);
});
