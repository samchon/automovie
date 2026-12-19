import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { measureArchetypeBody } from "./internal/measureArchetypeBody";

type Params = Partial<Record<AutoMovieArchetypeCart.Dimension, number>>;

/** What a read model states: the dimensions it fixes and those it bounds. */
const FIGURES = AutoMovieArchetypeCart.MODELS.figures as Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, number | undefined>>>>>
>;
const RANGES = AutoMovieArchetypeCart.MODELS.ranges as Readonly<
  Record<string, Readonly<Record<string, { minimum: number; maximum: number }>> | undefined>
>;
const BANDS = AutoMovieArchetypeCart.BANDS as unknown as Readonly<
  Record<string, Readonly<Record<string, { minimum: number; maximum: number }>>>
>;

const SHAFTS = AutoMovieArchetypeCart.MODELS.shafts as Readonly<
  Record<string, unknown>
>;

function create(kind: string, model: string, params: Record<string, number>) {
  const given: Params = params;
  return AutoMovieArchetypeCart.create(
    {
      kind: kind as AutoMovieArchetypeCart.Kind,
      model: model as AutoMovieArchetypeCart.Model,
      ...given,
    },
    1,
  );
}

/** The axes a refusal names. */
function axes(refused: ReturnType<typeof create>): string[] {
  return refused.success ? [] : (refused.errors ?? []).map(({ axis }) => axis);
}

describe("a clearance stated with no model", () => {
  for (const [kind, models] of Object.entries(FIGURES)) {
    const taking: string[] = Object.keys(models).filter(
      (model) => SHAFTS[model] === undefined,
    );
    if (taking.length === Object.keys(models).length) continue;
    test(`picks only a ${kind} model that takes it`, () => {
      const { minimum, maximum } = BANDS[kind]!["clearance"]!;
      for (let seed: number = 0; seed < 20; ++seed) {
        const built = AutoMovieArchetypeCart.create(
          {
            kind: kind as AutoMovieArchetypeCart.Kind,
            clearance: (minimum + maximum) / 2,
          },
          seed,
        );
        assert.ok(built.success, `seed ${seed}`);
        const model: string = String(built.value.provenance.models["model"]);
        assert.ok(taking.includes(model), `seed ${seed}: ${model}`);
      }
    });
  }
});

test("refuses a model on a trolley and castors on a wagon, naming the option", () => {
  for (const [option, params] of [
    ["model", { kind: "trolley", model: "brewster" }],
    ["castor", { kind: "wagon", castor: "mm100" }],
  ] as const) {
    const refused = AutoMovieArchetypeCart.create(
      params as AutoMovieArchetypeCart.IParams,
      1,
    );
    assert.equal(refused.success, false, `${option} is admitted`);
    assert.ok(axes(refused).includes(option), axes(refused).join(", "));
  }
});

test("refuses a model another kind of cart makes, listing the kind's own", () => {
  for (const [kind, model, values] of [
    ["cart", "brewster", ["multiUse", "dennettGig"]],
    ["rickshaw", "carter120", ["edo89210382", "edo90360001", "powerhouse245268"]],
    ["carriage", "dennettGig", ["brewster", "minerStevens", "peters"]],
  ] as const) {
    const refused = create(kind, model, {});
    assert.ok(!refused.success, `${kind} admits ${model}`);
    assert.deepEqual(axes(refused), ["model"]);
    assert.equal(refused.errors[0]!.value, model);
    assert.deepEqual(refused.errors[0]!.feasible, {
      kind: "alternatives",
      values,
    });
  }
});

test("reports a mass of nothing beside a model its kind does not take", () => {
  const refused = AutoMovieArchetypeCart.create({
    kind: "trolley",
    model: "brewster",
    mass: 0,
  } as AutoMovieArchetypeCart.IParams);
  assert.deepEqual(axes(refused).sort(), ["mass", "model"]);
});

test("gives a horse taller than the multi-use cart takes the gig's wheels", () => {
  for (let seed: number = 0; seed < 20; ++seed) {
    const built = AutoMovieArchetypeCart.create(
      { kind: "cart", withersHeight: 1.75 },
      seed,
    );
    assert.ok(built.success, `seed ${seed}`);
    assert.equal(built.value.provenance.models["model"], "dennettGig");
  }
});

/**
 * A read cart model fixes the dimensions its source states and bounds the rest
 * it was made for. The SDK refuses a value for a fixed dimension or one outside
 * the model's range, naming that dimension. It admits both ends of every
 * dimension the model leaves free, within its range, and the finished bodies at
 * the two ends differ.
 */
describe.each(Object.entries(FIGURES))("a read %s model", (kind, models) => {
  for (const [model, figures] of Object.entries(models)) {
    const fixed: string[] = Object.entries(figures)
      .filter(([, figure]) => figure !== undefined)
      .map(([dimension]) => dimension);
    const ranges = RANGES[model] ?? {};

    for (const dimension of fixed)
      test(`${model} refuses a value for its fixed ${dimension}`, () => {
        const band = BANDS[kind]![dimension];
        const refused = create(kind, model, {
          [dimension]: band === undefined ? figures[dimension]! * 1.1 : band.maximum,
        });
        assert.equal(refused.success, false);
        assert.ok(axes(refused).includes(dimension), axes(refused).join(", "));
      });

    for (const [dimension, range] of Object.entries(ranges))
      test(`${model} refuses a ${dimension} outside its range`, () => {
        const step: number = (range.maximum - range.minimum) / 10 || 0.01;
        for (const value of [range.minimum - step, range.maximum + step]) {
          const refused = create(kind, model, { [dimension]: value });
          assert.equal(refused.success, false, `${dimension} ${value} is admitted`);
          assert.ok(axes(refused).includes(dimension), axes(refused).join(", "));
        }
      });

    for (const [dimension, band] of Object.entries(BANDS[kind] ?? {})) {
      if (fixed.includes(dimension)) continue;
      const range = ranges[dimension];
      const lowest: number = Math.max(band.minimum, range?.minimum ?? -Infinity);
      const highest: number = Math.min(band.maximum, range?.maximum ?? Infinity);
      if (!(lowest <= highest)) continue;
      if (lowest === highest) continue;
      // Read shafts settle the gap behind the horse, so such a model has none.
      if (dimension === "clearance" && SHAFTS[model] !== undefined) {
        test(`${model} refuses a clearance, which its shafts settle`, () => {
          const refused = create(kind, model, { [dimension]: lowest });
          assert.equal(refused.success, false, "clearance is admitted");
          assert.ok(axes(refused).includes(dimension), axes(refused).join(", "));
        });
        continue;
      }
      test(`${model} admits its free ${dimension} at both ends and builds a different body at each`, () => {
        const bodies: string[] = [lowest, highest].map((value: number): string => {
          const built = create(kind, model, { [dimension]: value });
          assert.equal(built.success, true, `${dimension} ${value}: ${axes(built).join(", ")}`);
          return built.success ? measureArchetypeBody(built.value) : "";
        });
        assert.notEqual(bodies[0], bodies[1], `${dimension} changes nothing of the body`);
      });
    }
  }
});
