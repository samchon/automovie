import { PROJECTILE_FLIGHT } from "../../internal/stage-prop-geometry/PROJECTILE_FLIGHT";
import { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { PROJECTILE_INPUTS } from "../../executable/cases/internal/PROJECTILE_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

function build(declaration: IAutoMovieModelDeclaration) {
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

describe("stage stone and projectile declarations", (): void => {
  test("a stage stone takes its diameter from its mass and gravity and centres its body grip", (): void => {
    for (const [mass, gravity] of [
      [0.5, 2.6],
      [0.75, 2.66],
      [1, 2.72],
    ] as const) {
      const built = build(
        AutoMovieArchetypeProjectile.create({ kind: "stone", mass, gravity }),
      );
      const diameter: number = built.model.dimensions.diameter!;
      const expected: number = Math.cbrt((6 * mass) / (Math.PI * 1000 * gravity));
      assert.ok(Math.abs(diameter - expected) <= 1e-12);
      const yExtent = archetypeExtent(built.reader, "y");
      const xExtent = archetypeExtent(built.reader, "x");
      assert.ok(Math.abs(yExtent.low) <= 1e-9);
      assert.ok(Math.abs(yExtent.size - diameter) <= 1e-9);
      assert.ok(Math.abs(xExtent.size - diameter) <= 1e-9);
      const body = built.model.affordances.find(({ id }) => id === "body")!;
      assert.ok(Math.abs(body.frame.translation.y - diameter / 2) <= 1e-9);
      assert.ok(Math.abs(body.aperture! - diameter) <= 1e-9);
      assert.equal(built.model.restitution, PROJECTILE_FLIGHT.ground);
      assert.equal(built.model.drag, null);
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
    // A stated diameter overrides the stone's gravity law.
    const stated = build(
      AutoMovieArchetypeProjectile.create({
        kind: "stone",
        mass: 0.75,
        gravity: 2.66,
        diameter: 0.08,
      }),
    );
    assert.equal(stated.model.dimensions.diameter, 0.08);
    assert.ok(Math.abs(archetypeExtent(stated.reader, "y").size - 0.08) <= 1e-9);
  });

  test("NMM 11461 bolt requires explicit headWidth and mass and Met 33754 requires explicit diameter", (): void => {
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeProjectile.create({
          kind: "bolt",
          model: "nmm11461",
          pinch: 0.03,
        }),
      ).success,
      "nmm11461 without headWidth and mass",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeProjectile.create({
          kind: "bolt",
          model: "met33754",
          pinch: 0.03,
        }),
      ).success,
      "met33754 without diameter",
    );

    const nmm = build(
      AutoMovieArchetypeProjectile.create({
        kind: "bolt",
        model: "nmm11461",
        headWidth: 0.014,
        mass: 0.068,
        pinch: 0.03,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(nmm.reader, "y").high - PROJECTILE_MODELS.bolt.nmm11461.length) <= 1e-9);
    assert.ok(Math.abs(nmm.model.properties!.mass - 0.068) <= 1e-12);
    // Steel head is denser than ash shaft, shifting centre of mass above midpoint.
    assert.ok(nmm.model.properties!.centerOfMass.y > PROJECTILE_MODELS.bolt.nmm11461.length / 2);
    assert.deepEqual(inspectArchetypeModel(compiler, nmm.publication), []);

    const met = build(
      AutoMovieArchetypeProjectile.create({
        kind: "bolt",
        model: "met33754",
        diameter: 0.0136,
        pinch: 0.03,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(met.reader, "y").high - PROJECTILE_MODELS.bolt.met33754.length) <= 1e-9);
    assert.ok(Math.abs(met.model.properties!.mass - PROJECTILE_MODELS.bolt.met33754.mass) <= 1e-12);
    assert.deepEqual(inspectArchetypeModel(compiler, met.publication), []);
  });

  test("arrows and bolts of the author's own sizes carry a pointed head and feathers", (): void => {
    const { arrowSpecimen, boltSpecimen } = PROJECTILE_INPUTS;
    for (const [params, count] of [
      [{ kind: "arrow", ...arrowSpecimen }, 3],
      [{ kind: "bolt", ...boltSpecimen }, 2],
      [{ kind: "bolt", ...boltSpecimen, fletching: { ...boltSpecimen.fletching, count: 4 } }, 4],
    ] as const) {
      const built = build(AutoMovieArchetypeProjectile.create(params));
      const { length, diameter, mass, head, fletching } = params;
      assert.ok(Math.abs(archetypeExtent(built.reader, "y").high - length) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(built.reader, "y", ["head"]).size - head) <= 1e-9);
      assert.equal(built.model.parts.filter(({ id }) => id.startsWith("vane-")).length, count);
      const feather = archetypeExtent(built.reader, "y", ["vane-0"]);
      assert.ok(Math.abs(feather.low - fletching.place) <= 1e-9);
      assert.ok(Math.abs(feather.size - fletching.length) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(built.reader, "z", ["vane-0"]).low - diameter / 2) <= 1e-9);
      assert.ok(Math.abs(built.model.properties!.mass - mass) <= 1e-12);
      // The head outweighs the feathers.
      assert.ok(built.model.properties!.centerOfMass.y > length / 2);
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
    const arrow = build(AutoMovieArchetypeProjectile.create({ kind: "arrow", ...arrowSpecimen }));
    assert.ok(Math.abs(arrow.model.masses.head! - arrowSpecimen.headMass) <= 1e-12);
    // A read arrow stays the bare shaft its record measures.
    const bare = build(AutoMovieArchetypeProjectile.create({ kind: "arrow", ...PROJECTILE_INPUTS.arrow }, 1));
    assert.deepEqual(bare.model.parts.map(({ id }) => id), ["shaft"]);
  });

  test("shot, grenades, cartridges and stones take the author's own sizes and material", (): void => {
    const shot = build(AutoMovieArchetypeProjectile.create({
      kind: "roundShot",
      sizes: "specimen", diameter: 0.05, mass: 0.17, material: "stone",
    }));
    assert.ok(Math.abs(archetypeExtent(shot.reader, "x").size - 0.05) <= 1e-9);
    const grenade = build(AutoMovieArchetypeProjectile.create({
      kind: "grenade",
      sizes: "specimen", diameter: 0.057, length: 0.1, mass: 0.35, fuzeRadius: 0.012,
    }));
    assert.ok(Math.abs(archetypeExtent(grenade.reader, "y").size - 0.1) <= 1e-9);
    const cartridge = build(AutoMovieArchetypeProjectile.create({
      kind: "cartridge",
      sizes: "specimen", diameter: 0.019, length: 0.08, mass: 0.05,
    }));
    assert.ok(Math.abs(archetypeExtent(cartridge.reader, "y").size - 0.08) <= 1e-9);
    const stone = build(AutoMovieArchetypeProjectile.create({ kind: "stone", sizes: "specimen", mass: 4, gravity: 2.4 }));
    assert.ok(Math.abs(stone.model.dimensions.diameter! - Math.cbrt((6 * 4) / (Math.PI * 1000 * 2.4))) <= 1e-12);
    assertArchetypeFault(
      AutoMovieArchetypeProjectile.create({ kind: "roundShot", sizes: "specimen", diameter: 0.05 }),
      /The specimen has a mass/,
    );
    assertArchetypeFault(
      AutoMovieArchetypeProjectile.create({
        kind: "grenade",
        sizes: "specimen", diameter: 0.057, length: 0.05, mass: 0.35, fuzeRadius: 0.012,
      }),
      /holds (?:its|the) body and the fuze on it/,
    );
  });

  test("round shot applies cited sphere drag while ball, grenade and cartridge require explicit unmeasured inputs", (): void => {
    const shot = build(
      AutoMovieArchetypeProjectile.create({ kind: "roundShot", model: "sixPounder" }),
    );
    const shotDiameter = shot.model.dimensions.diameter!;
    assert.equal(shot.model.drag?.coefficient, PROJECTILE_FLIGHT.sphere);
    assert.ok(
      Math.abs(
        shot.model.drag!.area -
          (Math.PI * shotDiameter * shotDiameter) / 4,
      ) <= 1e-12,
    );
    assert.equal(shot.model.restitution, null);
    assert.deepEqual(inspectArchetypeModel(compiler, shot.publication), []);

    assert.ok(
      !compiler.model.compile(AutoMovieArchetypeProjectile.create({ kind: "ball" }))
        .success,
    );
    const ball = build(
      AutoMovieArchetypeProjectile.create({
        kind: "ball",
        diameter: 0.0176,
        mass: 0.0324,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(ball.reader, "x").size - 0.0176) <= 1e-9);
    assert.equal(ball.model.drag, null);
    assert.deepEqual(inspectArchetypeModel(compiler, ball.publication), []);

    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeProjectile.create({ kind: "grenade" }),
      ).success,
    );
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypeProjectile.create({
          kind: "grenade",
          fuzeRadius: 0.04,
        }),
      ).success,
      "a fuze wider than its ball is drawn as measured",
    );
    const grenade = build(
      AutoMovieArchetypeProjectile.create({
        kind: "grenade",
        fuzeRadius: 0.015,
      }),
    );
    assert.ok(
      Math.abs(
        archetypeExtent(grenade.reader, "y").size - grenade.model.dimensions.length!,
      ) <= 1e-9,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, grenade.publication), []);

    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeProjectile.create({ kind: "cartridge" }),
      ).success,
    );
    const cartridge = build(
      AutoMovieArchetypeProjectile.create({
        kind: "cartridge",
        diameter: 0.0165,
      }),
    );
    assert.ok(
      Math.abs(
        archetypeExtent(cartridge.reader, "y").size -
          cartridge.model.dimensions.length!,
      ) <= 1e-9,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, cartridge.publication), []);
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(A.model("projectile-part", root)));
    const make = (params?: AutoMovieArchetypeProjectile.IPartParams): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeProjectile.part(params));
    try {
      requireArchetypeFixture(session.add(A.model("projectile-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ kind: "bolt" }),
        () => make({ kind: "roundShot", diameter: 0.095, kg: 2.7 }),
        () => make({ kind: "stone", diameter: 0.08, kg: 0.6 }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
