import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { PROJECTILE_INPUTS } from "../../executable/cases/internal/PROJECTILE_INPUTS";
import { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

let seq: number = 0;
function build(part: IAutoMoviePartAssembly) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(`proj-${++seq}`, AutoMovieArchetypePart.use(part))),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

describe("stage stone and projectile declarations", (): void => {
  test("a stage stone takes its diameter from its mass and gravity and centres its body grip", (): void => {
    for (const [mass, gravity] of [
      [0.5, 2.6],
      [0.75, 2.66],
      [1, 2.72],
    ] as const) {
      const built = build(
        AutoMovieArchetypeProjectile.part({ kind: "stone", kg: mass, gravity }),
      );
      const expected: number = Math.cbrt((6 * mass) / (Math.PI * 1000 * gravity));
      const yExtent = archetypeExtent(built.reader, "y");
      const xExtent = archetypeExtent(built.reader, "x");
      assert.ok(Math.abs(yExtent.low) <= 1e-9);
      assert.ok(Math.abs(yExtent.size - expected) <= 1e-9);
      assert.ok(Math.abs(xExtent.size - expected) <= 1e-9);
      const body = built.model.affordances.find(({ id }) => id === "body")!;
      assert.ok(Math.abs(body.frame.translation.y - expected / 2) <= 1e-9);
      assert.ok(Math.abs(built.model.properties!.mass - mass) <= 1e-12);
    }
    // A stated diameter overrides the stone's gravity law.
    const stated = build(
      AutoMovieArchetypeProjectile.part({
        kind: "stone",
        kg: 0.75,
        gravity: 2.66,
        diameter: 0.08,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(stated.reader, "y").size - 0.08) <= 1e-9);
  });

  test("NMM 11461 and Met 33754 bolts preserve record lengths, masses and forward balance", (): void => {
    const nmm = build(
      AutoMovieArchetypeProjectile.part({
        kind: "bolt",
        model: "nmm11461",
        headWidth: 0.014,
        kg: 0.068,
        pinch: 0.03,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(nmm.reader, "y").high - PROJECTILE_MODELS.bolt.nmm11461.length) <= 1e-9);
    assert.ok(Math.abs(nmm.model.properties!.mass - 0.068) <= 1e-12);
    // Steel head is denser than ash shaft, shifting centre of mass above midpoint.
    assert.ok(nmm.model.properties!.centerOfMass.y > PROJECTILE_MODELS.bolt.nmm11461.length / 2);

    const met = build(
      AutoMovieArchetypeProjectile.part({
        kind: "bolt",
        model: "met33754",
      }),
    );
    assert.ok(Math.abs(archetypeExtent(met.reader, "y").high - PROJECTILE_MODELS.bolt.met33754.length) <= 1e-9);
    assert.ok(Math.abs(met.model.properties!.mass - PROJECTILE_MODELS.bolt.met33754.mass) <= 1e-12);
  });

  test("arrows and bolts of the author's own sizes carry a pointed head and feathers", (): void => {
    const { arrowSpecimen, boltSpecimen } = PROJECTILE_INPUTS;
    for (const [params, count] of [
      [
        {
          kind: "arrow" as const,
          length: arrowSpecimen.length,
          diameter: arrowSpecimen.diameter,
          head: arrowSpecimen.head,
          headWidth: arrowSpecimen.headWidth,
          headKg: arrowSpecimen.headMass,
          pinch: arrowSpecimen.pinch,
          fletching: arrowSpecimen.fletching,
          kg: arrowSpecimen.mass,
        },
        3,
      ],
      [
        {
          kind: "bolt" as const,
          length: boltSpecimen.length,
          diameter: boltSpecimen.diameter,
          head: boltSpecimen.head,
          headWidth: boltSpecimen.headWidth,
          pinch: boltSpecimen.pinch,
          fletching: boltSpecimen.fletching,
          kg: boltSpecimen.mass,
        },
        2,
      ],
      [
        {
          kind: "bolt" as const,
          length: boltSpecimen.length,
          diameter: boltSpecimen.diameter,
          head: boltSpecimen.head,
          headWidth: boltSpecimen.headWidth,
          pinch: boltSpecimen.pinch,
          fletching: { ...boltSpecimen.fletching, count: 4 },
          kg: boltSpecimen.mass,
        },
        4,
      ],
    ] as const) {
      const built = build(AutoMovieArchetypeProjectile.part(params));
      const { length, diameter, kg, head, fletching } = params;
      assert.ok(Math.abs(archetypeExtent(built.reader, "y").high - length) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(built.reader, "y", pieceParts(built.model, "head")).size - head) <= 1e-9);
      const vanes = built.model.parts.filter(({ id, name }) => /^vane\d+/.test(name ?? id));
      assert.equal(vanes.length, count);
      const feather = archetypeExtent(built.reader, "y", pieceParts(built.model, "vane1"));
      assert.ok(Math.abs(feather.low - fletching.place) <= 1e-9);
      assert.ok(Math.abs(feather.size - fletching.length) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(built.reader, "z", pieceParts(built.model, "vane1")).low - diameter / 2) <= 1e-9);
      assert.ok(Math.abs(built.model.properties!.mass - kg) <= 1e-12);
      // The head outweighs the feathers.
      assert.ok(built.model.properties!.centerOfMass.y > length / 2);
    }
    const arrow = build(
      AutoMovieArchetypeProjectile.part({
        kind: "arrow",
        length: arrowSpecimen.length,
        diameter: arrowSpecimen.diameter,
        head: arrowSpecimen.head,
        headWidth: arrowSpecimen.headWidth,
        headKg: arrowSpecimen.headMass,
        pinch: arrowSpecimen.pinch,
        fletching: arrowSpecimen.fletching,
        kg: arrowSpecimen.mass,
      }),
    );
    const headMass = pieceParts(arrow.model, "head").reduce(
      (sum, id) => sum + (arrow.model.masses[id] ?? 0),
      0,
    );
    assert.ok(Math.abs(headMass - arrowSpecimen.headMass) <= 1e-12);
    // A read arrow stays the bare shaft its record measures.
    const bare = build(AutoMovieArchetypeProjectile.part({ kind: "arrow" }));
    assert.equal(bare.model.parts.length, 1);
  });

  test("shot, grenades, cartridges and stones take the author's own sizes and material", (): void => {
    const shot = build(
      AutoMovieArchetypeProjectile.part({
        kind: "roundShot",
        diameter: 0.05,
        kg: 0.17,
        matter: "stone",
      }),
    );
    assert.ok(Math.abs(archetypeExtent(shot.reader, "x").size - 0.05) <= 1e-9);
    const grenade = build(
      AutoMovieArchetypeProjectile.part({
        kind: "grenade",
        diameter: 0.057,
        length: 0.1,
        kg: 0.35,
        fuzeRadius: 0.012,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(grenade.reader, "y").size - 0.1) <= 1e-9);
    const cartridge = build(
      AutoMovieArchetypeProjectile.part({
        kind: "cartridge",
        diameter: 0.019,
        length: 0.08,
        kg: 0.05,
      }),
    );
    assert.ok(Math.abs(archetypeExtent(cartridge.reader, "y").size - 0.08) <= 1e-9);
    const stone = build(
      AutoMovieArchetypeProjectile.part({ kind: "stone", kg: 4, gravity: 2.4 }),
    );
    const expectedStone = Math.cbrt((6 * 4) / (Math.PI * 1000 * 2.4));
    assert.ok(Math.abs(archetypeExtent(stone.reader, "y").size - expectedStone) <= 1e-9);
  });

  test("round shot, ball, grenade and cartridge preserve diameters, lengths and dual detail", (): void => {
    const shotPart = AutoMovieArchetypeProjectile.part({ kind: "roundShot", model: "sixPounder" });
    const shot = build(shotPart);
    assert.ok(Math.abs(archetypeExtent(shot.reader, "x").size - PROJECTILE_MODELS.roundShot.sixPounder.diameter) <= 1e-9);

    const ballPart = AutoMovieArchetypeProjectile.part({ kind: "ball", diameter: 0.0176, kg: 0.0324 });
    const ball = build(ballPart);
    assert.ok(Math.abs(archetypeExtent(ball.reader, "x").size - 0.0176) <= 1e-9);

    const grenadePart = AutoMovieArchetypeProjectile.part({ kind: "grenade", fuzeRadius: 0.015 });
    const grenade = build(grenadePart);
    assert.ok(Math.abs(archetypeExtent(grenade.reader, "y").size - 3.53 * 0.0254) <= 1e-9);

    const cartridgePart = AutoMovieArchetypeProjectile.part({ kind: "cartridge", diameter: 0.0165 });
    const cartridge = build(cartridgePart);
    assert.ok(Math.abs(archetypeExtent(cartridge.reader, "y").size - 2.6 * 0.0254) <= 1e-9);

    assertPartDualDetail({
      shot: shotPart,
      ball: ballPart,
      grenade: grenadePart,
      cartridge: cartridgePart,
    });
  });
});
