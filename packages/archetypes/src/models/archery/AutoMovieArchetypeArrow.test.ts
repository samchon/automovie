import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeArrow } from "./AutoMovieArchetypeArrow";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/archery/AutoMovieArchetypeArrow.test.ts",
  line: 14,
  column: 18,
};

function build(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeArrow.Affordance,
    AutoMovieArchetypeArrow.Dimension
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

test("seats the nock socket at the origin, centres the shaft grip and puts point and tip at the length", (): void => {
  const specs: readonly AutoMovieArchetypeArrow.IParams[] = [
    { location, model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
    {
      location,
      model: "az472",
      diameter: 0.012,
      pinch: 0.03,
      dragCoefficient: 1.5,
    },
  ];
  for (const params of specs)
    for (const seed of [1, 2, 3]) {
      const built = build(AutoMovieArchetypeArrow.create(params, seed));
      const { model } = built;
      const length: number = model.dimensions.length!;
      const site = (id: AutoMovieArchetypeArrow.Affordance) =>
        model.affordances.find((contact) => contact.id === id)!;
      const height = (id: AutoMovieArchetypeArrow.Affordance): number =>
        site(id).frame.translation.y;
      const label: string = `${params.model}@${seed}`;
      assert.equal(site("nock").kind, "socket", label);
      assert.equal(site("nockGrip").kind, "handle", label);
      assert.equal(site("shaft").kind, "handle", label);
      assert.equal(site("point").kind, "surface", label);
      assert.equal(site("tip").kind, "surface", label);
      assert.ok(Math.abs(height("nock")) <= 1e-9, label);
      assert.ok(Math.abs(height("shaft") - length / 2) <= 1e-9, label);
      assert.ok(Math.abs(height("point") - length) <= 1e-9, label);
      assert.ok(Math.abs(height("tip") - length) <= 1e-9, label);
      assert.ok(Math.abs(height("nockGrip") - 0.03) <= 1e-9, label);
      // The shaft grip closes round the shaft's measured diameter.
      const across: number = archetypeExtent(built.reader, "x").size;
      assert.ok(Math.abs(site("shaft").aperture! - across) <= 1e-9, label);
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
});

test("weighs the read specimens and computes circular drag area only when dragCoefficient is supplied", (): void => {
  // Aston and Spencer: the Westminster Abbey arrow 50 g, Mary Rose AZ472/19 62.5 g.
  const westminster = build(
    AutoMovieArchetypeArrow.create(
      { location, model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
      1,
    ),
  );
  assert.ok(Math.abs(westminster.model.properties!.mass - 0.05) <= 1e-12);
  const drag = westminster.model.drag;
  assert.ok(drag !== null);
  assert.equal(drag.coefficient, 1.5);
  const span = archetypeExtent(westminster.reader, "x");
  assert.ok(
    Math.abs(drag.area - (Math.PI * span.size * span.size) / 4) <= 1e-12,
  );

  const az472 = build(
    AutoMovieArchetypeArrow.create(
      { location, model: "az472", diameter: 0.012, pinch: 0.03 },
      2,
    ),
  );
  assert.ok(Math.abs(az472.model.properties!.mass - 0.0625) <= 1e-12);
  assert.equal(az472.model.drag, null);
});

test("takes a stated length outside the read arrows' range", (): void => {
  for (const length of [0.5, 1.2]) {
    const { model } = build(
      AutoMovieArchetypeArrow.create({ location, model: "westminster", length, pinch: 0.03 }, 1),
    );
    const tip = model.affordances.find(({ id }) => id === "tip")!;
    assert.ok(Math.abs(tip.frame.translation.y - length) <= 1e-9, `${length}`);
  }
});

test("reports missing specimen measurements, invalid pinch or drag, and unknown specimen", (): void => {
  const cases: readonly [string, AutoMovieArchetypeArrow.IParams][] = [
    ["missing az472 diameter", { location, model: "az472", length: 0.78, pinch: 0.03 }],
    ["missing pinch", { location, model: "westminster", length: 0.78 }],
    ["pinch past shaft", { location, model: "westminster", length: 0.78, pinch: 0.6 }],
    ["non-positive drag", { location, model: "westminster", length: 0.78, pinch: 0.03, dragCoefficient: 0 }],
    ["unknown specimen", { location, model: "broadhead" as AutoMovieArchetypeArrow.Model, length: 0.78, pinch: 0.03 }],
  ];
  for (const [label, params] of cases) {
    const result = compiler.model.compile(AutoMovieArchetypeArrow.create(params, 1));
    requireDrawnFaults(result, label);
  }
});
