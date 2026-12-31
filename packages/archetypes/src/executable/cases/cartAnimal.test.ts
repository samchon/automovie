import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeOx } from "../../internal/models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypePony } from "../../internal/models/animals/equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCart } from "../../templates/vehicles/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "../../templates/vehicles/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "../../templates/vehicles/AutoMovieArchetypeHorseCart";
import { asPartCase } from "./internal/asPartCase";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { cartAnimal } from "./internal/cartAnimal";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const { harness } = EQUID_INPUTS.equipment;

/** A pony and an ox in the same harness, compiled once each. */
const TEAM = {
  pony: () => AutoMovieArchetypePony.create({ ...EQUID_INPUTS.pony, tack: harness }),
  ox: () =>
    AutoMovieArchetypeOx.create({
      ...AutoMovieArchetypeOx.REFERENCE,
      mass: 450,
      tack: { ...harness, saddleBehind: 0.45 },
    }),
} as const;

function animalOf(name: keyof typeof TEAM): IAutoMovieModelPublication.IRest {
  return requireArchetypeFixture(compiler.model.compile(TEAM[name]())).model;
}

function pointOf(model: IAutoMovieModelPublication.IRest, id: string) {
  const site = model.affordances.find((candidate) => candidate.id === id);
  assert.ok(site !== undefined, `missing site ${id}`);
  return site.frame.translation;
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

function gigOf(animal: AutoMovieArchetypeCart.IAnimal) {
  return compiler.model.compile(
    asPartCase("horseCart", AutoMovieArchetypeHorseCart.part({
      ...CART_INPUTS.cart,
      ...CART_SPECIMENS.dennettGig,
      model: "dennettGig",
      clearance: 0.3,
      animal,
    })),
  );
}

describe("a cart made to the harness of its animal", (): void => {
  const built: Partial<Record<keyof typeof TEAM, IAutoMovieModelPublication.IRest>> = {};
  for (const name of ["pony", "ox"] as const)
    test(`lays its shafts in the tugs of the ${name} and past its buttock`, (): void => {
      const animal = animalOf(name);
      const publication = requireArchetypeFixture(gigOf(animal));
      const cart = publication.model;
      built[name] = cart;
      const [tug, withers, buttock] = [
        pointOf(animal, "leftTug"),
        pointOf(animal, "withers"),
        pointOf(animal, "buttock"),
      ];
      near(withers.y, animal.dimensions.withersHeight!, "withers");
      near(pointOf(animal, "rightTug").x, -tug.x, "tugs");
      near(pointOf(animal, "hitch").y, tug.y, "the hitch between the tugs");
      assert.ok(withers.z > tug.z && tug.z > buttock.z, "the withers, the tugs, the buttock");

      near(pointOf(cart, "coupling").y, tug.y, "shaft height");
      near(pointOf(cart, "leftTrace").x, tug.x, "single tree");
      near(pointOf(cart, "leftTrace").y, pointOf(animal, "leftDraft").y, "draft height");
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const span = (axis: "x" | "z") =>
        requireArchetypeFixture(reader.read({
          type: "extent", state: {}, parts: ["shaft-left"],
          along: { x: 0, y: 0, z: 0, [axis]: 1 },
        }));
      near(
        (span("x").min + span("x").max) / 2,
        tug.x + cart.dimensions.shaftDiameter! / 2,
        "the shaft touches the barrel",
      );
      near(span("z").max - span("z").min, withers.z - buttock.z + 0.3, "shaft length");
      near(span("z").max - pointOf(cart, "coupling").z, withers.z - tug.z, "the tugs on the shafts");
    });

  test("has the same parts behind either of them", (): void => {
    assert.ok(built.pony && built.ox);
    assert.deepEqual(
      built.pony.parts.map(({ id }) => id),
      built.ox.parts.map(({ id }) => id),
    );
    assert.notEqual(built.pony.dimensions.shaftLength, built.ox.dimensions.shaftLength);
  });

  test("names the sites that an animal without a harness lacks", (): void => {
    const bare = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePony.create(EQUID_INPUTS.pony)),
    ).model;
    const faults = requireStatedFaults(gigOf(bare));
    for (const [dimension, site] of [
      ["tugHeight", "leftTug"], ["terretHeight", "leftTerret"], ["draftHeight", "leftDraft"],
      ["withersAhead", "withers"], ["buttockAhead", "buttock"],
    ] as const)
      assert.ok(
        faults.some(
          ({ segments, reason }) =>
            segments.at(-1) === dimension && reason.includes(`\`${site}\``),
        ),
        dimension,
      );
  });
});

describe("a pole made to the yoke of its animals", (): void => {
  const chariot = (params: AutoMovieArchetypeChariot.IPartParams) =>
    compiler.model.compile(
      asPartCase("chariot", AutoMovieArchetypeChariot.part({ model: "carter122", ...params }), { seed: 1 }),
    );

  test("ends at the withers, or at the hook of a yoke", (): void => {
    const end = (animal: AutoMovieArchetypeCart.IAnimal): number =>
      pointOf(requireArchetypeFixture(chariot({ animal })).model, "coupling").y;
    near(end(cartAnimal({}, 1.3)), 1.3, "withers");
    const yoked: AutoMovieArchetypeCart.IAnimal = {
      affordances: [{ id: "hitch", frame: { translation: { x: 0, y: 1.1, z: 0.5 } } }],
    };
    near(end(yoked), 1.1, "yoke");
  });

  test("tells the gap to a height that the author states beside them", (): void => {
    const faulty = chariot({ animal: cartAnimal(), tongueHeight: 1.5 });
    assert.deepEqual(
      requireStatedFaults(faulty).map(({ reason }) => reason),
      ["The pole ends at the yoke on the animals' withers."],
    );
    near(faulty.value!.model.dimensions.yokeGap!, -0.1, "gap");
    near(
      pointOf(requireArchetypeFixture(chariot({ tongueHeight: 1.5 })).model, "coupling").y,
      1.5,
      "without an animal",
    );
  });

  test("ends an own two-wheeler's pole there too", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        asPartCase("cart", AutoMovieArchetypeCart.part({
          kind: "own",
          carrier: { axles: 1, body: "platform", draught: "pole" },
          animal: cartAnimal({}, 1.4),
          mass: 35, wheelDiameter: 0.95, track: 1.7,
          floorWidth: 1, floorDepth: 0.5, railHeight: 0.8, poleLength: 2.5,
        })),
      ),
    );
    near(pointOf(model, "coupling").y, 1.4, "pole");
  });
});
