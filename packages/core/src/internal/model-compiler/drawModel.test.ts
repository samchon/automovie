import assert from "node:assert/strict";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
} from "@automovie/interface";
import { describe, it } from "vitest";

import { drawModel } from "./drawModel";

function band(
  minimum: number,
  maximum: number,
  whole?: true,
): IAutoMovieModelBand {
  return {
    minimum,
    maximum,
    unit: whole === true ? "" : "m",
    ...(whole === undefined ? {} : { whole }),
    source: "test",
  };
}

const SEEDS: readonly number[] = Array.from({ length: 200 }, (_, i) => i);

/** Two rows over the same three dimensions: a rope cut to a width and a reach. */
const ROPE: IAutoMovieModelDraw<"length" | "reach" | "separation"> = {
  family: "rope",
  units: { length: "m", reach: "m", separation: "m" },
  bands: {
    length: band(1, 3),
    reach: band(0.2, 2),
    separation: band(0.5, 3),
  },
  constraints: [
    { terms: { reach: 1, separation: -0.5 }, minimum: 0, reason: "half width" },
    { terms: { length: 1, reach: -2, separation: 0.5 }, minimum: 0, reason: "cut" },
  ],
};

/** A pane whose breaking energy only the author may give, above zero. */
const PANE: IAutoMovieModelDraw<"width" | "fracture"> = {
  family: "pane",
  units: { width: "m", fracture: "J" },
  bands: { width: band(0.4, 1.2) },
  limits: {
    fracture: { minimum: 0, maximum: null, open: "minimum", unit: "J", source: "test" },
  },
};

describe("drawModel", () => {
  it("admits a limited author value under its own name and never draws it", () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const absent = drawModel({ ...PANE, seed });
      assert.ok(absent.success, `seed ${seed}`);
      assert.equal(Object.hasOwn(absent.value.values, "fracture"), false);
      const given = drawModel({ ...PANE, seed, fixed: { fracture: 2.5 } });
      assert.ok(given.success, `seed ${seed}`);
      assert.equal(given.value.values.fracture, 2.5);
    }
    for (const fracture of [0, -1]) {
      const refused = drawModel({ ...PANE, fixed: { fracture } });
      assert.ok(!refused.success);
      assert.deepEqual(refused.errors.map(({ axis }) => axis), ["fracture"]);
      assert.deepEqual(refused.errors[0]!.feasible, {
        kind: "range", minimum: 0, maximum: null, unit: "J", open: "minimum",
      });
    }
  });

  it("refuses a limit that disagrees with the declared unit or a band of the same dimension", () => {
    assert.throws(() => drawModel({ ...PANE, units: { width: "m", fracture: "N" } }));
    assert.throws(() => drawModel({ ...PANE, bands: { ...PANE.bands, fracture: band(1, 2) } }));
  });

  it("meets rows that share dimensions for every seed", () => {
    for (const seed of SEEDS) {
      const result = drawModel({ ...ROPE, seed });
      assert.ok(result.success, `seed ${seed}`);
      const { length, reach, separation } = result.value.values as Record<
        string,
        number
      >;
      assert.ok(reach! - separation! / 2 >= -1e-6);
      assert.ok(length! - 2 * reach! + separation! / 2 >= -1e-6);
    }
  });

  it("fits whole numbers and continuous values to one total", () => {
    for (const seed of SEEDS) {
      const result = drawModel({
        family: "rail",
        units: { count: "", gap: "m" },
        seed,
        bands: { gap: band(0.1, 0.4), count: band(1, 9, true) },
        constraints: [
          { terms: { count: 0.2, gap: 1 }, minimum: 1, maximum: 1, reason: "total" },
        ],
      });
      assert.ok(result.success, `seed ${seed}`);
      const { count, gap } = result.value.values as Record<string, number>;
      assert.ok(Number.isInteger(count));
      assert.ok(Math.abs(0.2 * count! + gap! - 1) < 1e-6);
    }
  });

  it("fits ten lengths to one total and keeps each in its band", () => {
    const names: readonly string[] = Array.from({ length: 10 }, (_, i) => `l${i}`);
    for (const seed of SEEDS) {
      const result = drawModel({
        family: "chain",
        units: Object.fromEntries(names.map((name) => [name, "m" as const])),
        seed,
        bands: Object.fromEntries(names.map((name) => [name, band(0.1, 0.3)])),
        constraints: [
          {
            terms: Object.fromEntries(names.map((name, i) => [name, 0.1 * (i + 1)])),
            minimum: 1.1,
            maximum: 1.1,
            reason: "total",
          },
        ],
      });
      assert.ok(result.success, `seed ${seed}`);
      const values: number[] = names.map((name) => result.value.values[name]!);
      const total: number = values.reduce((sum, v, i) => sum + 0.1 * (i + 1) * v, 0);
      assert.ok(Math.abs(total - 1.1) < 1e-6);
      for (const value of values)
        assert.ok(value >= 0.1 - 1e-6 && value <= 0.3 + 1e-6);
    }
  });

  it("keeps an uncoupled draw when another dimension is fixed", () => {
    const draw: IAutoMovieModelDraw = {
      family: "box",
      units: { width: "m", depth: "m" },
      seed: 7,
      bands: { width: band(1, 2), depth: band(1, 2) },
    };
    const free = drawModel(draw);
    const fixed = drawModel({ ...draw, fixed: { width: 1.5 } });
    assert.ok(free.success && fixed.success);
    assert.equal(fixed.value.values.depth, free.value.values.depth);
    assert.equal(fixed.value.values.width, 1.5);
  });

  it("refuses fixed values that break a row and names its dimensions", () => {
    const result = drawModel({
      ...ROPE,
      fixed: { reach: 0.2, separation: 3 },
    });
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => error.axis),
      ["reach, separation"],
    );
  });

  it("reports every refused input at once", () => {
    const result = drawModel({
      family: "stairs",
      units: { steps: "", width: "m" },
      fixed: { steps: 2.5, width: 9 },
      bands: { steps: band(2, 20, true), width: band(1, 2) },
      choices: { kind: { value: "spiral", options: { straight: {} } } },
    });
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => error.axis),
      ["kind", "steps", "width"],
    );
  });

  it("scales a dimension by the power of the one it follows", () => {
    // A body of one density and shape weighs eight times as much at twice the
    // length.
    const fish: IAutoMovieModelDraw<"length" | "mass"> = {
      family: "fish",
      units: { length: "m", mass: "kg" },
      bands: { length: band(0.1, 1) },
      laws: {
        mass: {
          terms: [{ factor: 0.01, powers: { length: { power: 3, per: 0.01 } } }],
        },
      },
    };
    const short = drawModel({ ...fish, fixed: { length: 0.2 } });
    const long = drawModel({ ...fish, fixed: { length: 0.4 } });
    assert.ok(short.success && long.success);
    assert.ok(
      Math.abs(long.value.values.mass! / short.value.values.mass! - 8) < 1e-12,
    );
    // 20 cm at 0.01 per cubic centimetre.
    assert.ok(Math.abs(short.value.values.mass! - 80) < 1e-9);
    assert.ok(!drawModel({ ...fish, fixed: { mass: 2 } }).success);
  });

  it("gives a law's sum, or its most where the sum runs past it", () => {
    // A grip runs 0.3 of a bat's length past its 0.05 m knob, to two hands.
    const bat: IAutoMovieModelDraw<"length" | "span"> = {
      family: "bat",
      units: { length: "m", span: "m" },
      bands: { length: band(0.5, 1.2) },
      laws: {
        span: {
          terms: [{ factor: 0.3, powers: { length: 1 } }, { factor: -0.05 }],
          most: 0.25,
        },
      },
    };
    for (const [length, span] of [
      [0.6, 0.13],
      [1, 0.25],
      [1.2, 0.25],
    ] as const) {
      const drawn = drawModel({ ...bat, fixed: { length } });
      assert.ok(drawn.success);
      assert.ok(Math.abs(drawn.value.values.span! - span) < 1e-12);
    }
  });

  it("gives an oak's mass and stem by its species' own laws", () => {
    // Jenkins et al. 2003, hard maple, oak, hickory and beech: a trunk of 30 cm
    // carries 527 kg of dry wood above ground, about 0.61 of it stem wood.
    const tree: IAutoMovieModelDraw<"dbh" | "moisture" | "mass" | "stem"> = {
      family: "tree",
      units: { dbh: "m", moisture: "", mass: "kg", stem: "kg" },
      bands: { dbh: band(0.1, 1), moisture: { ...band(0, 1), unit: "" } },
      choices: {
        kind: {
          options: {
            oak: {
              laws: {
                stem: {
                  terms: [
                    {
                      factor: 1,
                      powers: { mass: 1 },
                      exponent: [
                        { factor: -0.3065 },
                        {
                          factor: -5.424,
                          powers: { dbh: { power: -1, per: 0.01 } },
                        },
                      ],
                    },
                  ],
                },
                mass: {
                  terms: [{}, { moisture: 1 }].map((wet) => ({
                    factor: 1,
                    powers: { ...wet, dbh: { power: 2.4342, per: 0.01 } },
                    exponent: [{ factor: -2.0127 }],
                  })),
                },
              },
            },
            bush: {},
          },
        },
      },
    };
    const dry = drawModel({ ...tree, fixed: { dbh: 0.3, moisture: 0 } });
    const wet = drawModel({ ...tree, fixed: { dbh: 0.3, moisture: 0.5 } });
    assert.ok(dry.success && wet.success);
    assert.ok(Math.abs(dry.value.values.mass! - 527) < 1);
    assert.ok(
      Math.abs(dry.value.values.stem! / dry.value.values.mass! - 0.614) < 1e-3,
    );
    assert.ok(
      Math.abs(wet.value.values.mass! / dry.value.values.mass! - 1.5) < 1e-12,
    );
  });

  it("refuses a dimension whose law gives no finite value", () => {
    const result = drawModel({
      family: "stone",
      units: { gravity: "", size: "m" },
      bands: { gravity: { ...band(0, 1), unit: "" } },
      fixed: { gravity: 0 },
      laws: { size: { terms: [{ factor: 1, powers: { gravity: -1 } }] } },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis }) => axis), ["size"]);
  });

  it("throws at laws that only read each other", () => {
    assert.throws(() =>
      drawModel({
        family: "loop",
        units: { a: "m", b: "m" },
        laws: {
          a: { terms: [{ factor: 1, powers: { b: 1 } }] },
          b: { terms: [{ factor: 1, powers: { a: 1 } }] },
        },
      }),
    );
  });

  it("draws inside the overlap of every range an option narrows", () => {
    const cart: IAutoMovieModelDraw<"withers"> = {
      family: "cart",
      units: { withers: "m" },
      choices: {
        // The model is selected before the kind that opens the range.
        model: { options: { gig: { narrows: { withers: band(1.4, 1.9) } } } },
        kind: { options: { horse: { bands: { withers: band(1.2, 1.6) } } } },
      },
    };
    for (const seed of SEEDS) {
      const result = drawModel({ ...cart, seed });
      assert.ok(result.success, `seed ${seed}`);
      assert.ok(
        result.value.values.withers! >= 1.4 &&
          result.value.values.withers! <= 1.6,
      );
    }
    assert.ok(!drawModel({ ...cart, fixed: { withers: 1.3 } }).success);
    const apart = drawModel({
      ...cart,
      choices: {
        ...cart.choices,
        kind: { options: { pony: { bands: { withers: band(1, 1.2) } } } },
      },
    });
    assert.ok(!apart.success);
    assert.deepEqual(apart.errors.map(({ axis }) => axis), ["withers"]);
  });

  it("selects nothing from an axis without options", () => {
    const draw: IAutoMovieModelDraw = {
      family: "keg",
      units: {},
      choices: { model: { options: {} } },
    };
    const free = drawModel(draw);
    assert.ok(free.success);
    assert.deepEqual(free.value.choices, {});
    assert.ok(
      !drawModel({
        ...draw,
        choices: { model: { value: "x", options: {} } },
      }).success,
    );
  });
});
