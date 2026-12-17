import type { IAutoMovieResult } from "@automovie/interface";

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { createProjectileArchetype } from "./createProjectileArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

type Projectile = Extract<ReturnType<typeof createProjectileArchetype>, IAutoMovieResult.ISuccess<unknown>>["value"];

const INCH: number = AutoMovieArchetypeUnits.INCH;

const make: (kind: AutoMovieArchetypeProjectile.Kind, seed: number) => Projectile = archetypeDrawOnce(
  (kind: AutoMovieArchetypeProjectile.Kind, seed: number): Projectile => requireArchetypeFixture(createProjectileArchetype({ kind }, seed)),
);

function length(kind: AutoMovieArchetypeProjectile.Kind, axis: "x" | "y"): (seed: number) => number {
  return (seed: number): number => archetypeExtent(make(kind, seed), axis).size;
}

function mass(kind: AutoMovieArchetypeProjectile.Kind): (seed: number) => number {
  return (seed: number): number => make(kind, seed).body.mass;
}

describe("createProjectileArchetype", (): void => {
  test("draws every projectile inside its cited size and weight", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (
          [
            ["ball diameter", 0.66 * INCH, 0.72 * INCH, length("ball", "x")],
            ["ball mass", AutoMovieArchetypeUnits.POUND / 14, AutoMovieArchetypeUnits.POUND / 14, mass("ball")],
            ["arrow length", 0.715, 0.854, length("arrow", "y")],
            ["arrow mass", 0.05, 0.0625, mass("arrow")],
            ["bolt length", 0.36, 0.437, length("bolt", "y")],
            ["grenade body", 2.5 * INCH, 2.5 * INCH, length("grenade", "x")],
            ["grenade length", 3.53 * INCH, 3.53 * INCH, length("grenade", "y")],
            ["grenade mass", 14 * AutoMovieArchetypeUnits.OUNCE, 14 * AutoMovieArchetypeUnits.OUNCE, mass("grenade")],
            ["shot diameter", 3.58 * INCH, 4.52 * INCH, length("roundShot", "x")],
          ] satisfies [string, number, number, (seed: number) => number][]
        ).map(([name, minimum, maximum, measure]) => ({
          name,
          minimum,
          maximum,
          source: "the cited records",
          measure,
        })),
      ),
      [],
    );
  });

  test("rests balls on the floor and puts nock and tip at a shaft's ends", (): void => {
    for (const seed of [0, 1, 2]) {
      for (const kind of ["ball", "roundShot"] satisfies AutoMovieArchetypeProjectile.Kind[])
        assert.ok(Math.abs(archetypeExtent(make(kind, seed), "y").low) <= 1e-12, `${kind}@${seed}`);
      for (const kind of ["arrow", "bolt"] satisfies AutoMovieArchetypeProjectile.Kind[]) {
        const shaft: Projectile = make(kind, seed);
        assert.ok(Math.abs(shaft.affordance("nock").frame.translation.y) <= 1e-12, `${kind}@${seed}`);
        assert.ok(
          Math.abs(shaft.affordance("tip").frame.translation.y - archetypeExtent(shaft, "y").high) <= 1e-12,
          `${kind}@${seed}`,
        );
      }
    }
  });

  test("casts each round shot model at its bore and weight", (): void => {
    for (const [model, diameter, pounds] of [
      ["sixPounder", 3.58, 6.1],
      ["twelvePounder", 4.52, 12.3],
    ] satisfies [AutoMovieArchetypeProjectile.IKindModels["roundShot"], number, number][]) {
      const shot: Projectile = requireArchetypeFixture(createProjectileArchetype({ kind: "roundShot", model }, 1));
      assert.ok(Math.abs(archetypeExtent(shot, "x").size - diameter * INCH) <= 1e-12, model);
      assert.ok(Math.abs(shot.body.mass - pounds * AutoMovieArchetypeUnits.POUND) <= 1e-12, model);
    }
  });

  test("balances a bolt ahead of its middle, so its steel point leads its flight", (): void => {
    for (const seed of [0, 1, 2]) {
      const bolt: Projectile = make("bolt", seed);
      assert.ok(bolt.properties.centerOfMass.y > bolt.dimensions.length! / 2, `${seed}`);
    }
  });
});
