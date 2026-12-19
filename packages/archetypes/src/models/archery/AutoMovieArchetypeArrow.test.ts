import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeArrow } from "./AutoMovieArchetypeArrow";

const MODELS = ["westminster", "az472"] as const;

test("seats the nock socket at the origin, centres the shaft grip and puts point and tip at the length", (): void => {
  for (const model of MODELS)
    for (const seed of [1, 2, 3]) {
      const arrow = requireArchetypeFixture(
        AutoMovieArchetypeArrow.create({ model }, seed),
      );
      const length: number = arrow.dimensions.length!;
      const height = (id: AutoMovieArchetypeArrow.Affordance): number =>
        arrow.affordance(id).frame.translation.y;
      const label: string = `${model}@${seed}`;
      assert.equal(arrow.affordance("nock").kind, "socket", label);
      assert.equal(arrow.affordance("nockGrip").kind, "handle", label);
      assert.equal(arrow.affordance("shaft").kind, "handle", label);
      assert.equal(arrow.affordance("point").kind, "surface", label);
      assert.equal(arrow.affordance("tip").kind, "surface", label);
      assert.ok(Math.abs(height("nock")) <= 1e-9, label);
      assert.ok(Math.abs(height("shaft") - length / 2) <= 1e-9, label);
      assert.ok(Math.abs(height("point") - length) <= 1e-9, label);
      assert.ok(Math.abs(height("tip") - length) <= 1e-9, label);
      assert.ok(height("nockGrip") > 0 && height("nockGrip") < height("shaft"), label);
      // The shaft grip closes round the shaft's measured diameter.
      const across: number = archetypeExtent(arrow, "x").size;
      assert.ok(Math.abs(arrow.affordance("shaft").aperture! - across) <= 1e-9, label);
    }
});

test("weighs within the read specimens' 50 to 62.5 g and meets the air with its shaft's section", (): void => {
  // Aston and Spencer: the Westminster Abbey arrow 50 g, Mary Rose AZ472/19 62.5 g.
  for (const model of MODELS)
    for (const seed of [1, 2, 3]) {
      const arrow = requireArchetypeFixture(
        AutoMovieArchetypeArrow.create({ model }, seed),
      );
      const label: string = `${model}@${seed}`;
      const mass: number = arrow.properties!.mass;
      assert.ok(mass >= 0.05 - 1e-12 && mass <= 0.0625 + 1e-12, label);
      const drag = arrow.body.drag;
      assert.ok(drag !== undefined && drag !== null, label);
      // The shaft flies point first, so the air meets its round section.
      const span = archetypeExtent(arrow, "x");
      assert.ok(Math.abs(drag.area - (Math.PI * span.size * span.size) / 4) <= 1e-12, label);
    }
});

test("refuses a length or diameter outside the Mary Rose bands and an unknown specimen, naming each", (): void => {
  assertArchetypeRefused(
    AutoMovieArchetypeArrow.create({ length: 0.5 }),
    { axis: "length" },
    "length below the band",
  );
  assertArchetypeRefused(
    AutoMovieArchetypeArrow.create({ length: 1.2 }),
    { axis: "length" },
    "length above the band",
  );
  assertArchetypeRefused(
    AutoMovieArchetypeArrow.create({ model: "az472", diameter: 0.02 }),
    { axis: "diameter" },
    "diameter above the band",
  );
  assertArchetypeRefused(
    AutoMovieArchetypeArrow.create({
      model: "broadhead" as AutoMovieArchetypeArrow.Model,
    }),
    { axis: "model" },
    "unknown specimen",
  );
});
