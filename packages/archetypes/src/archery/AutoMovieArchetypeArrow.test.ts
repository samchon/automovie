import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeArrow } from "./AutoMovieArchetypeArrow";
import { AutoMovieArchetypeProjectile } from "../weapons/AutoMovieArchetypeProjectile";
import { archetypeBandSweep } from "../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../internal/test/archetypes/assertArchetypeRefused";
import { assertArchetypeSurfaces } from "../internal/test/archetypes/assertArchetypeSurfaces";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

/** Assert that no numeric component of a transform carries signed negative zero. */
function assertNoNegativeZero(frame: IAutoMovieTransform, label: string): void {
  const values: readonly [string, number][] = [
    ["translation.x", frame.translation.x],
    ["translation.y", frame.translation.y],
    ["translation.z", frame.translation.z],
    ["rotation.x", frame.rotation.x],
    ["rotation.y", frame.rotation.y],
    ["rotation.z", frame.rotation.z],
    ["rotation.w", frame.rotation.w],
    ["scale.x", frame.scale.x],
    ["scale.y", frame.scale.y],
    ["scale.z", frame.scale.z],
  ];
  for (const [axis, value] of values)
    assert.equal(Object.is(value, -0), false, `${label}.${axis} must not be -0`);
}

describe("AutoMovieArchetypeArrow", (): void => {
  test("draws inside cited Mary Rose length, diameter and specimen mass bands", (): void => {
    const make = (seed: number) =>
      requireArchetypeFixture(AutoMovieArchetypeArrow.create({}, seed));
    type Arrow = ReturnType<typeof make>;
    assert.deepEqual(
      archetypeBandSweep.measure([
        {
          name: "arrow length",
          minimum: 0.715,
          maximum: 0.854,
          source: "Aston and Spencer",
          measure: (arrow: Arrow): number => archetypeExtent(arrow, "y").size,
        },
        {
          name: "arrow diameter",
          minimum: 0.011,
          maximum: 0.013,
          source: "Aston and Spencer",
          measure: (arrow: Arrow): number => arrow.affordance("shaft").aperture!,
        },
        {
          name: "arrow mass",
          minimum: 0.05,
          maximum: 0.0625,
          source: "Aston and Spencer",
          measure: (arrow: Arrow): number => arrow.body.mass,
        },
      ], make),
      [],
    );
  });

  test("serializes identically for identical parameters and seeds", (): void => {
    const first = requireArchetypeFixture(
      AutoMovieArchetypeArrow.create({ model: "az472", id: "war-arrow" }, 42),
    );
    const second = requireArchetypeFixture(
      AutoMovieArchetypeArrow.create({ model: "az472", id: "war-arrow" }, 42),
    );
    assert.equal(JSON.stringify(first), JSON.stringify(second));
  });

  test("exposes canonicalized nock, nockGrip, shaft, point and tip rest affordances with no -0", (): void => {
    for (const model of ["westminster", "az472"] as const) {
      for (const seed of [undefined, 0, 7]) {
        const arrow = requireArchetypeFixture(
          AutoMovieArchetypeArrow.create({ model }, seed),
        );
        const length: number = arrow.dimensions.length!;
        assert.ok(Math.abs(arrow.affordance("nock").frame.translation.y) <= 1e-12);
        assert.ok(
          Math.abs(arrow.affordance("shaft").frame.translation.y - length / 2) <= 1e-12,
        );
        assert.ok(
          Math.abs(arrow.affordance("point").frame.translation.y - length) <= 1e-12,
        );
        assert.ok(
          Math.abs(arrow.affordance("tip").frame.translation.y - length) <= 1e-12,
        );
        assert.equal(arrow.affordance("nock").kind, "socket");
        assert.equal(arrow.affordance("nockGrip").kind, "handle");
        assert.equal(arrow.affordance("shaft").kind, "handle");
        assert.equal(arrow.affordance("point").kind, "surface");
        for (const affordance of arrow.affordances)
          assertNoNegativeZero(affordance.frame, `${model}@${seed}.${affordance.id}`);
      }
    }
  });

  test("declares wood resting friction and cited arrow flight drag and embed depth", (): void => {
    const arrow = requireArchetypeFixture(
      AutoMovieArchetypeArrow.create({ model: "westminster", length: 0.8 }),
    );
    const wood: [number, undefined] = [(0.61 + 0.88) / 2, undefined];
    assertArchetypeSurfaces(arrow, { shaft: "wood" }, wood);
    assert.equal(arrow.body.drag?.coefficient, AutoMovieArchetypeProjectile.FLIGHT.arrow);
    assert.ok(
      Math.abs(arrow.body.drag!.area - Math.PI * (0.011 / 2) ** 2) <= 1e-12,
    );
    assert.equal(
      arrow.body.contact?.embed,
      AutoMovieArchetypeProjectile.FLIGHT.arrowEmbed,
    );
  });

  test("refuses out-of-range length or diameter overrides and unknown specimens", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeArrow.create({ length: 0.5 }),
      { axis: "length" },
      "length below minimum",
    );
    assertArchetypeRefused(
      AutoMovieArchetypeArrow.create({ length: 1.2 }),
      { axis: "length" },
      "length above maximum",
    );
    assertArchetypeRefused(
      AutoMovieArchetypeArrow.create({ model: "az472", diameter: 0.02 }),
      { axis: "diameter" },
      "diameter above maximum",
    );
    assertArchetypeRefused(
      AutoMovieArchetypeArrow.create({
        model: "broadhead" as AutoMovieArchetypeArrow.Model,
      }),
      { axis: "model" },
      "unknown specimen",
    );
  });
});
