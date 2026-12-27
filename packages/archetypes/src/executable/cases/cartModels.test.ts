import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";
import { listArchetypeFaults } from "./internal/listArchetypeFaults";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Kind = AutoMovieArchetypeCart.Kind;
type Model = AutoMovieArchetypeCart.Model;

function create(
  kind: Kind,
  model: Model | "specimen",
  sizes: Partial<Record<AutoMovieArchetypeCart.Dimension, number>>,
) {
  return compiler.model.compile(AutoMovieArchetypeCart.create({
    kind,
    model,
    ...CART_INPUTS[kind],
    measurements: CART_SPECIMENS,
    ...sizes,
  }, 1));
}

function axes(result: ReturnType<typeof create>): string[] {
  return listArchetypeFaults(result).map(({ segments }) =>
    String(segments.at(-1) === "value" ? segments.at(-2) : segments.at(-1)),
  );
}

test("reports a model on a trolley and castors on a wagon, naming the option", () => {
  for (const [option, params] of [
    ["model", { kind: "trolley", model: "brewster" }],
    ["castor", { kind: "wagon", castor: "mm100" }],
  ] as const) {
    const faulty = compiler.model.compile(AutoMovieArchetypeCart.create({
      ...CART_INPUTS[params.kind],
      ...params,
    }, 1));
    requireDrawnFaults(faulty, `${option}`);
    assert.ok(axes(faulty).includes(option), axes(faulty).join(", "));
  }
});

test("reports a model another kind of cart makes, listing the kind's own", () => {
  for (const [kind, model, values] of [
    ["cart", "brewster", ["multiUse", "dennettGig", "specimen"]],
    ["rickshaw", "carter120", ["edo89210382", "edo90360001", "powerhouse245268", "specimen"]],
    ["carriage", "dennettGig", ["brewster", "minerStevens", "peters", "specimen"]],
  ] as const) {
    const faulty = create(kind, model, {});
    const faults = requireDrawnFaults(faulty, `${kind} admits ${model}`);
    assert.deepEqual(axes(faulty), ["model"]);
    assert.equal(faults[0]!.value, model);
    const feasible = faults[0]!.feasible;
    assert.equal(feasible?.kind, "alternatives");
    assert.deepEqual({ ...feasible, values: [...feasible.values].sort() }, {
      kind: "alternatives",
      values: [...values].sort(),
    });
  }
});

/** Carriers of an author's own sizes, which no read model has. */
const OWN = {
  cart: { wheelDiameter: 1.2, track: 1.4, clearance: 0.3 },
  rickshaw: { length: 2.3, width: 1.1, wheelDiameter: 1 },
  chariot: {
    floorWidth: 1, railHeight: 0.8, floorDepth: 0.5, poleLength: 2.5,
    wheelDiameter: 0.95, track: 1.7, mass: 35,
  },
  carriage: {
    height: 2, width: 1.74, length: 3.72, wheelbase: 2.35,
    frontWheelDiameter: 0.93, wheelDiameter: 1.22,
  },
} as const;

for (const kind of ["cart", "rickshaw", "chariot", "carriage"] as const)
  test(`builds a ${kind} of its author's own sizes and asks for the wheel left out`, () => {
    const own: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>> = OWN[kind];
    const { dimensions } = requireArchetypeFixture(create(kind, "specimen", own)).model;
    for (const [dimension, size] of Object.entries(own))
      assert.equal(dimensions[dimension], size, dimension);
    const { wheelDiameter: _wheel, ...rest } = own;
    const faulty = create(kind, "specimen", rest);
    requireDrawnFaults(faulty, kind);
    assert.ok(axes(faulty).includes("wheelDiameter"), axes(faulty).join(", "));
  });

test("takes the shafts of an author's own cart by their length as well", () => {
  const { clearance: _clearance, ...own } = OWN.cart;
  const { dimensions } = requireArchetypeFixture(
    create("cart", "specimen", { ...own, shaftLength: 2.1 }),
  ).model;
  assert.equal(dimensions.shaftLength, 2.1);
  assert.ok(Math.abs(dimensions.clearance! - (2.1 - 1.72)) <= 1e-12);
});

test("weighs every part with matter of a shopping trolley, and each link of it", () => {
  const { REFERENCE } = AutoMovieArchetypeShoppingTrolley;
  const bare = AutoMovieArchetypeShoppingTrolley.create({ ...REFERENCE, id: "coated-trolley" }, 1);
  // A coat on every part changes the look of the trolley and no mass.
  const declared = { ...bare, parts: bare.parts.map((part) => ({ ...part, roughness: 0.55 })) };
  assert.ok(compiler.add(declared).success);
  const trolley = requireArchetypeFixture(compiler.model.compile(declared.id));
  // A part with matter and no mass would leave the force on the whole chassis unknown.
  assert.deepEqual(requireArchetypeFixture(compiler.model.product(trolley, { type: "unweighed" })), []);
  const { masses } = trolley.model;
  const moments = requireArchetypeFixture(compiler.model.product(trolley, { type: "moments" }));
  assert.deepEqual(
    Object.keys(masses).filter((id) => masses[id]! > 0).sort(),
    Object.keys(moments).sort(),
  );
  const at = (second: number) => ({ type: "instant", id: `at ${second}` }) as const;
  const { motion } = requireArchetypeFixture(compiler.staging.compile({ staging: {
    type: "staging", id: "parked", end: at(1),
    tolerance: { distance: 0.005, angle: 1, time: 0.001 }, gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    bodies: [{
      id: "cart", fixed: true, rig: { type: "reference", target: "model", id: declared.id },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
    statements: [{ type: "instant", id: at(1).id, at: { type: "second", second: 1 } }],
  } }));
  const { rig } = motion.bodies[0]!.rig;
  assert.deepEqual(rig.links.filter(({ mass }) => mass === null).map(({ id }) => id), []);
  assert.ok(Math.abs(rig.links.reduce((sum, { mass }) => sum + mass!.mass, 0) - REFERENCE.mass) < 1e-9);
});

test("reports a mass of nothing beside a model its kind does not take", () => {
  const faulty = create("trolley", "brewster", { mass: 0 });
  assert.deepEqual(axes(faulty).sort(), ["mass", "model"]);
});
