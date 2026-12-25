import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";
import { cartAnimal } from "./internal/cartAnimal";
import { listArchetypeFaults } from "./internal/listArchetypeFaults";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Kind = AutoMovieArchetypeCart.Kind;
type Model = AutoMovieArchetypeCart.Model;

function create(
  kind: Kind,
  model: Model | "specimen" | undefined,
  params: Partial<Record<AutoMovieArchetypeCart.Dimension, number>>,
  seed = 1,
) {
  // The animal's height is the animal's to state.
  const { withersHeight, ...sizes } = params;
  return compiler.model.compile(AutoMovieArchetypeCart.create({
    kind,
    model,
    ...CART_INPUTS[kind],
    measurements: CART_SPECIMENS,
    ...(withersHeight === undefined ? {} : { animal: cartAnimal({}, withersHeight) }),
    ...sizes,
  }, seed));
}

function axes(result: ReturnType<typeof create>): string[] {
  return listArchetypeFaults(result).map(({ segments }) =>
    String(segments.at(-1) === "value" ? segments.at(-2) : segments.at(-1)),
  );
}

test("a supplied clearance selects the cart without catalogue shafts", () => {
  for (let seed = 0; seed < 20; ++seed) {
    const built = requireArchetypeFixture(create("cart", undefined, { clearance: 0.35 }, seed));
    assert.equal(built.model.provenance.models["model"], "dennettGig");
  }
});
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

test("reports a mass of nothing beside a model its kind does not take", () => {
  const faulty = create("trolley", "brewster", { mass: 0 });
  assert.deepEqual(axes(faulty).sort(), ["mass", "model"]);
});

test("gives a horse taller than the multi-use cart takes the gig's wheels", () => {
  for (let seed: number = 0; seed < 20; ++seed) {
    const built = create("cart", undefined, { withersHeight: 1.75 }, seed);
    assert.ok(built.success, `seed ${seed}`);
    assert.equal(built.value.model.provenance.models["model"], "dennettGig");
  }
});

/**
 * A read cart model fixes the dimensions its source states and bounds the rest
 * it was made for. The SDK reports a value for a fixed dimension or one outside
 * the model's range, naming that dimension. It admits both ends of every
 * dimension the model leaves free, within its range, and the finished bodies at
 * the two ends differ.
 */
const ROWS = {
  cart: ["multiUse", "dennettGig"],
  chariot: ["carter120", "carter121", "carter122", "carter161", "carter332", "carter333"],
  carriage: ["brewster", "minerStevens", "peters"],
  rickshaw: ["edo89210382", "edo90360001", "powerhouse245268"],
} as const;

for (const kind of ["cart", "chariot", "carriage", "rickshaw"] as const) {
  for (const model of ROWS[kind]) {
    const figures = AutoMovieArchetypeCart.MODELS.figures[kind][model]!;
    const fixed = Object.entries(figures);
    const ranges = AutoMovieArchetypeCart.MODELS.ranges[model] ?? {};
    for (const [dimension, figure] of fixed) {
      if (typeof figure !== "number") continue;
      test(`${model} reports a value for its fixed ${dimension}`, () => {
        const faulty = create(kind, model, {
          [dimension]: figure * 1.1,
        });
        requireDrawnFaults(faulty);
        assert.ok(axes(faulty).includes(dimension), axes(faulty).join(", "));
      });
    }

    for (const [dimension, range] of Object.entries(ranges))
      test(`${model} reports a ${dimension} outside its range`, () => {
        const step: number = (range.maximum - range.minimum) / 10 || 0.01;
        for (const value of [range.minimum - step, range.maximum + step]) {
          const faulty = create(kind, model, { [dimension]: value });
          requireDrawnFaults(faulty, `${dimension} ${value}`);
          assert.ok(axes(faulty).includes(dimension), axes(faulty).join(", "));
        }
      });

    const baseline = requireArchetypeFixture(create(kind, model, {}));
    const bands = { ...baseline.model.provenance.bands };
    if (model === "multiUse") {
      const clearance = AutoMovieArchetypeCart.BANDS.cart.clearance!;
      assert.ok("minimum" in clearance);
      bands.clearance = clearance;
    }
    for (const [dimension, band] of Object.entries(bands)) {
      if (!band || Object.hasOwn(figures, dimension)) continue;
      const { minimum: lowest, maximum: highest } = band;
      if (lowest === highest) continue;
      // Read shafts settle the gap behind the horse, so such a model has none.
      if (dimension === "clearance" && AutoMovieArchetypeCart.MODELS.shafts[model] !== undefined) {
        test(`${model} reports a clearance, which its shafts settle`, () => {
          const faulty = create(kind, model, { [dimension]: lowest });
          const faults = requireDrawnFaults(faulty, "clearance");
          assert.ok(
            faults.some(({ reason }) => reason.startsWith("The shafts are as long as the animal")),
            faults.map(({ reason }) => reason).join(", "),
          );
        });
        continue;
      }
      test(`${model} admits its free ${dimension} at both ends and builds a different body at each`, () => {
        const bodies: string[] = [lowest, highest].map((value: number): string => {
          const built = create(kind, model, { [dimension]: value });
          assert.equal(built.success, true, `${dimension} ${value}: ${axes(built).join(", ")}`);
          const { model: rest } = built.value;
          return JSON.stringify([
            requireArchetypeFixture(compiler.model.product(built.value, { type: "restExtent" })),
            requireArchetypeFixture(compiler.model.product(built.value, { type: "body" })),
            rest.properties, rest.affordances, rest.parts,
          ]);
        });
        assert.notEqual(bodies[0], bodies[1], `${dimension} changes nothing of the body`);
      });
    }
  }
}
