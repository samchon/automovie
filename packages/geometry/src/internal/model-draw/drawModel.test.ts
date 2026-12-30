import type {
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { drawModel } from "./drawModel";
import { modelArithmetic } from "./modelArithmetic";

const box: IAutoMovieModelDraw = {
  family: "box", units: { width: "m", height: "m", sum: "m" },
  bands: {
    width: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "design" } },
    height: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "design" } },
  },
  laws: { sum: { operator: "+", left: { dimension: "width" }, right: { dimension: "height" } } },
};

test("a constraint on repeated members applies precisely when their count is admitted", () => {
  for (const value of [2, 0, -1, 2.5, Number.NaN, 5, 4]) {
    const result = drawModel({
      family: "rail", units: { pitch: "m" }, fixed: { pitch: 2 },
      constraints: [{
        requires: [{ name: "posts", value, least: 1, most: 4, reason: "Whole posts." }],
        terms: { pitch: value }, maximum: 3, reason: "The row must fit the opening.",
      }, { terms: { pitch: 1 }, maximum: 1, reason: "The pitch has its own limit." }],
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((finding) => finding.segments),
      value === 2 || value === 4 ? [["constraints", 0], ["constraints", 1]] : [["constraints", 1]]);
  }
});

test("a row that depends on two counts uses their shared ceiling before reading coefficients", () => {
  for (const peer of [3, 4, 1, 6, 2.5]) {
    const result = drawModel({
      family: "frame", units: { pitch: "m" }, fixed: { pitch: 1 },
      constraints: [{
        requires: [{
          name: "stations", value: 4, least: 2, reason: "Whole stations.",
          budget: { total: 7, peer: { least: 2, value: peer } },
        }],
        terms: { pitch: 4 }, maximum: 3, reason: "The stations must fit.",
      }],
    });
    assert.equal(result.success, peer === 4);
    if (!result.success) assert.deepEqual(result.errors.map(({ segments }) => segments), [["constraints", 0]]);
  }
});

test("a strict comparison jumps at the first representable greater size and returns a number", () => {
  for (const rise of [6 - 4 * Number.EPSILON, 6, 6 + 4 * Number.EPSILON]) {
    const result: ReturnType<typeof drawModel> = drawModel({
      family: "riser", units: { rise: "m", limit: "m", steps: "" }, fixed: { rise, limit: 6 },
      laws: { steps: { operator: "+", left: 2, right: {
        operator: ">", left: { dimension: "rise" }, right: { dimension: "limit" },
      } } },
    });
    assert.ok(result.success);
    assert.equal(result.value.dimensions.steps, rise > 6 ? 3 : 2);
  }
});

test("a strict comparison refuses incompatible inputs and a dimensional result", () => {
  for (const [limit, answer] of [["kg", ""], ["m", "m"]] as const) {
    const result: ReturnType<typeof drawModel> = drawModel({
      family: "limit", units: { rise: "m", limit, answer }, fixed: { rise: 8, limit: 6 },
      laws: { answer: { operator: ">", left: { dimension: "rise" }, right: { dimension: "limit" } } },
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments }) => segments.includes("answer")));
  }
});

test("only absent draw policies report missing on both axes and bands", () => {
  const result = drawModel({
    ...box, choices: { finish: { options: { plain: {}, bright: {} } } },
    fixed: { height: 0 },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.filter((e) => e.kind === "missing").map((e) => e.segments),
    [["choices", "finish"], ["bands", "width"]]);
  assert.ok(result.errors.some((e) => e.kind === "range" && e.segments[0] === "fixed"));
});

test("an explicit unseeded policy respects fixed choices and constrained bands", () => {
  const result = drawModel({
    ...box, unseeded: "midpoint",
    choices: { size: { options: { small: { fixed: { width: 1 } }, large: { fixed: { width: 2 } } } } },
    constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" }],
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.dimensions, { width: 2, height: 1.5, sum: 3.5 });
  assert.deepEqual(drawModel({ ...box, seed: 7, unseeded: "midpoint" }), drawModel({ ...box, seed: 7 }));
});

test("midpoints cover finite ranges even when their sum or width overflows", (): void => {
  const max: number = Number.MAX_VALUE;
  const whole: number = Number.MAX_SAFE_INTEGER;
  for (const [minimum, maximum, integer, expected] of [
    [-max, max, false, 0], [max / 2, max, false, 0.75 * max],
    [-whole, whole - 2, true, -1], [whole - 1, whole, true, whole],
    [-6, -1, true, -3], [2, 8, true, 5],
  ] as const) {
    const result: ReturnType<typeof drawModel> = drawModel({
      family: "scale", units: { x: "" }, unseeded: "midpoint",
      bands: { x: { unit: "", source: { type: "estimate", reason: "design" }, minimum, maximum, whole: integer || undefined } },
    });
    assert.ok(result.success);
    assert.equal(result.value.dimensions.x, expected);
  }
});

test("seeded sampling over a wide opposite-sign continuous band stays interior without overflowing", (): void => {
  const wide: number = 1e308;
  let interior: number = 0;
  for (let seed: number = 1; seed <= 16; ++seed) {
    const result = drawModel({
      family: "wide", units: { x: "" }, seed,
      bands: { x: { unit: "", minimum: -wide, maximum: wide, source: { type: "estimate", reason: "wide" } } },
    });
    assert.ok(result.success);
    const x: number = result.value.dimensions.x!;
    assert.ok(x >= -wide && x <= wide);
    if (x > -wide && x < wide) ++interior;
  }
  assert.ok(interior > 0, "expected interior draws rather than clamping overflowed span to maximum");
});

test("unseeded axes skip incompatible options and preserve explicit choices", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "rack", unseeded: "midpoint", units: { slots: "" },
    bands: { slots: { minimum: 1, maximum: 8, whole: true, source: { type: "estimate", reason: "capacity" }, unit: "" } },
    constraints: [{ terms: { slots: 1 }, minimum: 2.2, maximum: 6.9, reason: "load" }],
  };
  const options = { wide: { fixed: { slots: 6 } }, absent: { fixed: { slots: 9 } }, medium: {} };
  const auto = drawModel({ ...input, choices: { rack: { options } } });
  assert.ok(auto.success);
  assert.equal(auto.value.provenance.models.rack, "medium");
  assert.equal(auto.value.dimensions.slots, 5);
  const explicit = drawModel({ ...input, choices: { rack: { options, value: "wide" } } });
  assert.ok(explicit.success);
  assert.equal(explicit.value.dimensions.slots, 6);
  // What is stated is drawn as stated, and an open axis takes the first option that fits.
  for (const [result, rack, slots] of [
    [drawModel({ ...input, choices: { rack: { options, value: "absent" } } }), "absent", 9],
    [drawModel({ ...input, unseeded: undefined, choices: { rack: { options } } }), "medium", 5],
  ] as const) {
    assert.ok(!result.success);
    assert.ok(result.errors.length);
    assert.equal(result.value?.provenance.models.rack, rack);
    assert.equal(result.value.dimensions.slots, slots);
  }
});

test("a size is drawn as stated, with a warning past its band and an error against a row", (): void => {
  const result = drawModel({ ...box, fixed: { width: 7, height: 0.5 },
    constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" }] });
  assert.ok(!result.success);
  assert.deepEqual(result.value?.dimensions, { height: 0.5, width: 7, sum: 7.5 });
  assert.deepEqual(result.errors.map(({ segments }) => segments),
    [["constraints", 0]]);
  assert.deepEqual(result.warnings?.map(({ segments, severity }) => [segments, severity]),
    [[["fixed", "height"], "warning"], [["fixed", "width"], "warning"]]);
  assert.deepEqual(result.warnings![1]!.feasible, { kind: "range", minimum: 1, maximum: 3, unit: "m" });
});

test("a stated size takes the place of its law and figure, and a limit beside them binds only it", (): void => {
  const above = { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "a sum" } as const;
  const input: IAutoMovieModelDraw = { ...box, unseeded: "midpoint", limits: { sum: above } };
  const followed = drawModel(input);
  assert.ok(followed.success && !followed.warnings);
  assert.equal(followed.value.dimensions.sum, 4);
  const stated = drawModel({ ...input, fixed: { sum: 9 } });
  assert.ok(stated.success && !stated.warnings);
  assert.deepEqual(stated.value.dimensions, { height: 2, width: 2, sum: 9 });
  const flat = drawModel({ ...input, fixed: { sum: 0 } });
  assert.ok(!flat.success);
  assert.deepEqual(flat.errors.map(({ segments }) => segments), [["fixed", "sum"]]);
  assert.equal(flat.value?.dimensions.sum, 0);
  const catalogue = (width: number) => drawModel({ family: "ball", units: { width: "m" }, fixed: { width },
    choices: { size: { value: "five", options: { five: { figures: { width: 0.22 } } } } } });
  const same = catalogue(0.22);
  assert.ok(same.success && !same.warnings);
  assert.deepEqual(same.value.provenance.figures, { width: "five" });
  const other = catalogue(0.25);
  assert.ok(other.success);
  assert.equal(other.value.dimensions.width, 0.25);
  assert.deepEqual(other.value.provenance.figures, {});
  assert.deepEqual(other.warnings?.map(({ segments, value }) => [segments, value]), [[["fixed", "width"], 0.25]]);
});

test("the one published size of a preset fills in, and gives way to a stated one without a warning", (): void => {
  const bed = (fixed: Readonly<Partial<Record<"width", number>>>) => drawModel({ family: "bed", units: { width: "m" }, seed: 7, fixed,
    bands: { width: { unit: "m", value: 1.6, source: { type: "document", title: "a catalogue", place: "page 4" } } } });
  const published = bed({});
  assert.ok(published.success && !published.warnings);
  assert.equal(published.value.dimensions.width, 1.6);
  const own = bed({ width: 1.83 });
  assert.ok(own.success && !own.warnings);
  assert.equal(own.value.dimensions.width, 1.83);
  const wrong = bed({ width: -1.83 });
  assert.ok(!wrong.success);
  assert.deepEqual(wrong.errors.map(({ segments, reason }) => [segments, reason.includes("a catalogue, page 4")]), [[["fixed", "width"], true]]);
});

test("a stated size on the wrong side of zero for its band is an error", (): void => {
  const trial = (minimum: number, width: number) => drawModel({ family: "rod", units: { width: "m" }, fixed: { width },
    bands: { width: { unit: "m", minimum, maximum: 3, source: { type: "estimate", reason: "design" } } } }).success;
  assert.deepEqual([[1, 0], [1, -1], [0, 0], [0, -1], [-1, -2], [1, 0.1]].map(([least, width]) => trial(least!, width!)),
    [false, false, true, false, true, true]);
});

test("a size without a seed takes the middle of its band, and one that nothing supplies is left out", (): void => {
  const open = drawModel(box);
  assert.ok(!open.success);
  assert.deepEqual(open.value?.dimensions, { height: 2, width: 2, sum: 4 });
  assert.deepEqual(
    open.errors.map(({ segments, value }) => [segments, value]),
    [[["bands", "height"], 2], [["bands", "width"], 2]],
  );
  for (const error of open.errors)
    assert.match(error.reason, /drawn at midpoint 2/);
  const weighed = drawModel({ family: "scales", units: { mass: "kg", width: "m", load: "kg" }, fixed: { width: 1 },
    limits: { mass: { unit: "kg", minimum: 0, maximum: null, required: true, source: "weighing" } },
    laws: { load: { operator: "*", left: 2, right: { dimension: "mass" } } } });
  assert.ok(!weighed.success);
  assert.deepEqual(weighed.value?.dimensions, { width: 1 });
  // The load that reads the missing mass has no fault of its own.
  assert.deepEqual(weighed.errors.map(({ segments }) => segments), [["fixed", "mass"]]);
});

test("an unknown option gives way to the first that fits the other choices", (): void => {
  const band = (minimum: number, maximum: number) =>
    ({ bands: { width: { unit: "m", minimum, maximum, source: { type: "estimate", reason: "maker" } } } }) as const;
  const result = drawModel({ family: "catalogue", units: { width: "m" }, fixed: { width: 5 },
    choices: { model: { value: "none", options: { big: band(4, 6), small: band(1, 3), vast: band(4, 9) } } } });
  assert.ok(!result.success);
  assert.equal(result.value?.provenance.models.model, "big");
  assert.equal(result.value.dimensions.width, 5);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["choices", "model", "value"]]);
  assert.deepEqual(result.errors[0]!.feasible, { kind: "alternatives", values: ["big", "small", "vast"] });

  // A size supplied only by an unknown later sibling must not make a sound earlier axis inactive.
  const carBase: IAutoMovieModelDraw = {
    family: "van",
    unseeded: "midpoint",
    units: { recline: "degrees", wheel: "m" },
    fixed: { recline: 35, wheel: 0.6898 },
    choices: {
      back: {
        options: {
          fixed: { limits: { recline: { unit: "degrees", minimum: 0, maximum: 0, source: "seat" } } },
          moving: { limits: { recline: { unit: "degrees", minimum: 0, open: "minimum", maximum: null, source: "seat" } } },
        },
      },
      tyre: {
        value: "r18",
        options: {
          r16: { figures: { wheel: 0.6859 } },
          r17: { figures: { wheel: 0.6898 } },
        },
      },
    },
  };
  const unknownTyre = drawModel(carBase);
  assert.ok(!unknownTyre.success);
  assert.equal(unknownTyre.value?.provenance.models.back, "moving");
  assert.equal(unknownTyre.value?.provenance.models.tyre, "r17");
  assert.deepEqual(unknownTyre.errors.map(({ segments }) => segments), [["choices", "tyre", "value"]]);

  const knownTyre = drawModel({
    ...carBase,
    choices: {
      ...carBase.choices,
      tyre: { ...carBase.choices!.tyre!, value: "r17" },
    },
  });
  assert.ok(knownTyre.success);
  assert.deepEqual(unknownTyre.value?.dimensions, knownTyre.value.dimensions);

  // Control: a genuinely inactive size on an option of `back` (not supplied by `tyre`) still disqualifies `fixed`.
  const withSpoiler = drawModel({
    ...carBase,
    units: { recline: "degrees", wheel: "m", headrest: "m" },
    fixed: { recline: 0, wheel: 0.6898, headrest: 0.25 },
    choices: {
      back: {
        options: {
          fixed: { limits: { recline: { unit: "degrees", minimum: 0, maximum: 0, source: "seat" } } },
          moving: {
            limits: {
              recline: { unit: "degrees", minimum: 0, maximum: 45, source: "seat" },
              headrest: { unit: "m", minimum: 0.1, maximum: 0.4, source: "seat" },
            },
          },
        },
      },
      tyre: carBase.choices!.tyre!,
    },
  });
  assert.ok(!withSpoiler.success);
  assert.equal(withSpoiler.value?.provenance.models.back, "moving");
  assert.equal(withSpoiler.value?.provenance.models.tyre, "r17");
  assert.deepEqual(withSpoiler.errors.map(({ segments }) => segments), [["choices", "tyre", "value"]]);
});

test("rounding alone breaks neither a row nor a dependent limit, and a real miss does", (): void => {
  // The parts add up to the whole in decimals. In binary their sum lies above it.
  assert.ok(0.1 + 0.2 > 0.3);
  const trial = (whole: number) => drawModel({
    family: "hull", units: { keel: "m", plank: "m", depth: "m", spare: "m", whole: "m" },
    fixed: { keel: 0.1, plank: 0.2, spare: whole, whole },
    laws: { depth: { operator: "+", left: { dimension: "keel" }, right: { dimension: "plank" } } },
    limits: { spare: { unit: "m", minimum: "depth", maximum: null, source: "fit" } },
    constraints: [{ terms: { whole: 1, depth: -1 }, minimum: 0, reason: "draught" }],
  });
  assert.ok(trial(0.3).success);
  const short = trial(0.3 - 1e-14);
  assert.ok(!short.success);
  assert.deepEqual(short.errors.map(({ segments }) => segments), [["fixed", "spare"], ["constraints", 0]]);
});

test("a row leaves out the bounds that it calls open", (): void => {
  const trial = (inner: number, open?: "minimum" | "maximum" | "both") => drawModel({
    family: "ring", units: { inner: "m", outer: "m" }, fixed: { inner, outer: 1 },
    constraints: [{ terms: { outer: 1, inner: -1 }, minimum: 0, maximum: 0.5, reason: "wall", ...(open && { open }) }],
  }).success;
  assert.deepEqual([0.5, 0.75, 1].map((inner) => trial(inner)), [true, true, true]);
  assert.deepEqual([0.5, 0.75, 1].map((inner) => trial(inner, "minimum")), [true, true, false]);
  assert.deepEqual([0.5, 0.75, 1].map((inner) => trial(inner, "maximum")), [false, true, true]);
  assert.deepEqual([0.5, 0.75, 1].map((inner) => trial(inner, "both")), [false, true, false]);
});

test("each dimension owns a stream and fixed siblings restrict a coupled band", (): void => {
  const full: ReturnType<typeof drawModel> = drawModel({ ...box, seed: 42 });
  const fixed: ReturnType<typeof drawModel> = drawModel({ ...box, seed: 42, fixed: { width: 1 } });
  assert.ok(full.success && fixed.success);
  assert.equal(full.value.dimensions.height, fixed.value.dimensions.height);
  const forced: ReturnType<typeof drawModel> = drawModel({
    ...box, fixed: { width: 3 },
    constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" }],
  });
  assert.ok(forced.success);
  assert.deepEqual(forced.value.dimensions, { width: 3, height: 1, sum: 4 });
});

test("cold draws are independent of option and dimension record insertion order", (): void => {
  const a: IAutoMovieModelDraw = { ...box, seed: 11, choices: { kind: { options: { a: {}, b: {} } } },
    constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" }] };
  const b: IAutoMovieModelDraw = { ...a, units: { sum: "m", height: "m", width: "m" },
    choices: { kind: { options: { b: {}, a: {} } } } };
  assert.deepEqual(drawModel(a), drawModel(b));
});

test("eligible options account for dependent axes before consuming a random draw", (): void => {
  const trial: IAutoMovieModelDraw = {
    ...box, seed: 9, fixed: { width: 3 }, units: { ...box.units, mass: "kg" },
    choices: {
      style: { options: {
        small: { narrows: { width: { minimum: 1, maximum: 2, source: { type: "estimate", reason: "small" }, unit: "m" } } },
        missing: { limits: { mass: { unit: "kg", minimum: 0, maximum: null, source: "scale", required: true } } },
        wrong: { choices: { size: { value: "S", options: { S: { figures: { width: 1 } }, L: {} } } } },
        large: { fixed: { mass: 7 }, limits: {
          mass: { unit: "kg", minimum: 0, maximum: null, source: "scale", required: true },
        } },
      } },
    },
  };
  const result = drawModel(trial);
  assert.ok(result.success);
  assert.deepEqual(result.value.provenance.models, { style: "large" });
  assert.equal(result.value.dimensions.mass, 7);
  const style = trial.choices!.style!;
  const small = drawModel({ ...trial, choices: { style: { ...style, value: "small" } } });
  assert.ok(small.success);
  assert.equal(small.value.dimensions.width, 3);
  assert.deepEqual(small.warnings?.map(({ segments }) => segments), [["fixed", "width"]]);
  const impossible = drawModel({ ...trial, fixed: { width: 3, mass: -1 } });
  assert.ok(!impossible.success);
  for (const name of Object.keys(style.options)) assert.ok(impossible.errors[0]!.reason.includes(name));
});

test("a nested option cannot replace a required parent measurement with an optional one", (): void => {
  const result = drawModel({
    family: "scales", units: { mass: "kg" }, choices: { style: { value: "parent", options: { parent: {
      limits: { mass: { unit: "kg", minimum: 0, maximum: null, required: true, source: "weighing" } },
      choices: { variant: { value: "child", options: { child: {
        limits: { mass: { unit: "kg", minimum: 0, maximum: null, source: "optional" } },
      } } } },
    } } } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments),
    [["choices", "variant", "options", "child", "limits", "mass"], ["fixed", "mass"]]);
});

test("an invalid option cannot hide missing required author measurements", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "mounted", units: { mass: "kg" },
    choices: { variant: { value: "missing", options: { measured: {} } } },
    limits: { mass: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "kg", source: "scale" } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.segments), [["choices", "variant", "value"], ["fixed", "mass"]]);
});

test("attribute an impossible selection to a measurement only when it rules out every candidate", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "catalogue", seed: 1, units: { width: "m", mass: "kg" }, fixed: { width: -4 },
  };
  const narrow = { bands: { width: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "catalogue" } } } } as const;
  const weighed = { limits: { mass: { unit: "kg", minimum: 0, maximum: null, required: true, source: "scale" } } } as const;
  const mixed = drawModel({ ...input, choices: { model: { options: { narrow, weighed } } } });
  assert.ok(!mixed.success);
  assert.deepEqual(mixed.errors.map((error) => error.segments), [["choices", "model"]]);
  const same = drawModel({ ...input, choices: { model: { options: { narrow, other: narrow } } } });
  assert.ok(!same.success);
  assert.deepEqual(same.errors.map((error) => error.segments), [["fixed", "width"]]);
  assert.equal(same.errors[0]!.value, -4);
  // A size past the ranges of every candidate rules none of them out.
  const wide = drawModel({ ...input, fixed: { width: 4 }, choices: { model: { options: { narrow, weighed } } } });
  assert.ok(wide.success);
  assert.deepEqual([wide.value.provenance.models.model, wide.value.dimensions.width], ["narrow", 4]);
  assert.deepEqual(wide.warnings?.map(({ segments }) => segments), [["fixed", "width"]]);
  const catalogue = { figures: { width: 2 } };
  const computed = { laws: { width: { operator: "+", left: 1, right: 2 } } } as const;
  const nested = { choices: { fit: { options: { catalogue, computed } } } };
  const derived = drawModel({ ...input, fixed: { width: 4 }, choices: { model: { options: { narrow, nested } } } });
  assert.ok(derived.success && !derived.warnings);
  assert.deepEqual(derived.value.provenance.models, { model: "nested", fit: "computed" });
  assert.equal(derived.value.dimensions.width, 4);
});

test("constraints on arithmetic results are checked after resolving their inputs", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    ...box, fixed: { width: 2, height: 2 },
    constraints: [{ terms: { sum: 1 }, maximum: 3, reason: "span" }],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["constraints", 0]);
});

test("constant formulas on either bound narrow a draw and check the completed row", () => {
  const minimum = { operator: "+", left: 1, right: 0.5 } as const;
  const maximum = { operator: "*", left: 1.25, right: 2 } as const;
  for (const fixed of [{}, { width: 1 }, { width: 2 }, { width: 3 }]) {
    const base = { ...box, fixed, seed: 3 };
    const terms = { width: 1 };
    const reason = "interval";
    assert.deepEqual(
      drawModel({ ...base, constraints: [{ terms, minimum, maximum, reason }] }),
      drawModel({ ...base, constraints: [{ terms, minimum: 1.5, maximum: 2.5, reason }] }),
    );
  }
  const broken = { operator: "/", left: 1, right: 0 } as const;
  const result = drawModel({
    ...box, fixed: { width: 2, height: 3 },
    constraints: [
      { terms: { width: 1 }, minimum: broken, maximum: broken, reason: "ratio" },
      { terms: { height: 1 }, maximum, reason: "clearance" },
    ],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["constraints", 0, "minimum"], ["constraints", 0, "maximum"], ["constraints", 1],
  ]);
});

test("a coefficient stated as a formula binds a draw as its number does", (): void => {
  const source = { type: "estimate", reason: "design" } as const;
  const body = (
    share: number | IAutoMovieModelDeclaration.IExpression<never>, rest: Partial<IAutoMovieModelDraw>,
  ) => drawModel({
    family: "body", units: { bout: "m", waist: "m" }, unseeded: "midpoint",
    bands: {
      bout: { unit: "m", minimum: 0.2, maximum: 0.4, source },
      waist: { unit: "m", minimum: 0.1, maximum: 0.3, source },
    },
    constraints: [{ terms: { bout: share, waist: -0.5 }, minimum: 0, reason: "outline" }],
    ...rest,
  });
  for (const angle of [0, 35, 60, 80]) {
    const formula = { operator: "/", left: { function: "cos", of: angle }, right: 2 } as const;
    const share: number = cosBinary64(angle * (Math.PI / 180)) / 2;
    for (const rest of [
      {}, { seed: 7 }, { fixed: { bout: 0.4 } }, { fixed: { bout: 0.2, waist: 0.3 } }, { fixed: { bout: 0.4, waist: 0.1 } },
    ]) assert.deepEqual(body(formula, rest), body(share, rest), `${angle} degrees, ${JSON.stringify(rest)}`);
  }
  // At 60 degrees the bout ends at a quarter of its width on each side.
  const half = { operator: "/", left: { function: "cos", of: 60 }, right: 2 } as const;
  const wide = body(half, { fixed: { bout: 0.4, waist: 0.25 } });
  assert.ok(!wide.success);
  assert.deepEqual(wide.errors.map(({ segments, reason }) => [segments, reason]), [[["constraints", 0], "outline"]]);
  assert.ok(body(half, { fixed: { bout: 0.4, waist: 0.15 } }).success);
});

test("a coefficient without a value is told once, and the other rows still bind", (): void => {
  const result = drawModel({
    ...box, fixed: { width: 3, height: 3 },
    constraints: [
      { terms: { width: { operator: "/", left: 1, right: 0 }, height: 1 }, maximum: 0, reason: "ratio" },
      { terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" },
    ],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments, reason }) => [segments, reason]),
    [[["constraints", 0, "terms", "width"], "A dimension divisor is zero"], [["constraints", 1], "perimeter"]]);
  assert.deepEqual(result.value?.dimensions, { height: 3, width: 3, sum: 6 });
});

test("lesser spans retain units and both operands must be valid", (): void => {
  assert.deepEqual(modelArithmetic({ operator: "min", left: 3, right: { dimension: "depth" } },
    () => ({ value: 2, unit: "m" })), { value: 2, unit: "m" });
  assert.throws(() => modelArithmetic({ operator: "min", left: 3, right: { operator: "*", left: 1e308, right: 10 } },
    () => ({ value: 1 })), RangeError);
});

test("a draw reports a size of zero, one past its range, missing seeds and incompatible units", (): void => {
  const invalid: ReturnType<typeof drawModel> = drawModel({ ...box, fixed: { width: 0, height: 4 } });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((e) => e.segments), [["fixed", "width"]]);
  assert.deepEqual(invalid.warnings?.map((e) => e.segments), [["fixed", "height"]]);
  assert.ok(!drawModel(box).success);
  assert.ok(!drawModel({ ...box, seed: 1, units: { ...box.units, sum: "kg" } }).success);
});

test("independent options never probe a fixed measurement outside their branches", (): void => {
  let reads: number = 0;
  const input: IAutoMovieModelDraw = {
    family: "door", seed: 9, units: { width: "m", height: "m" },
    fixed: { get width(): number { ++reads; return 0; } },
    choices: {
      kind: { value: "panel", options: { panel: { bands: box.bands } } },
      trim: { options: { plain: {}, glazed: {} } },
    },
  };
  const result = drawModel(input);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.segments), [["fixed", "width"]]);
  assert.equal(reads, 1); // Only the selected measurement binds the width.
});

test("a stated count is drawn whole, and an invalid count reports once and yields zero downstream", (): void => {
  const count = { unit: "", minimum: 2, maximum: null, whole: true, source: "ladder" } as const;
  const ladder = (rungs: number) => drawModel({ family: "ladder", units: { rungs: "", rise: "m" }, fixed: { rungs },
    limits: { rungs: count }, laws: { rise: { operator: "*", left: { dimension: "rungs" }, right: 0.3 } } });
  const whole = ladder(7);
  assert.ok(whole.success);
  assert.equal(whole.value.dimensions.rungs, 7);
  assert.equal(whole.value.dimensions.rise, 2.1);
  for (const invalid of [6.6, 1.4, 0.5, 0, -1]) {
    const res = ladder(invalid);
    assert.ok(!res.success);
    assert.deepEqual(
      res.errors.map(({ segments, value }) => [segments, value]),
      [[["fixed", "rungs"], invalid]],
    );
    assert.equal(res.value?.dimensions.rungs, 0);
    assert.equal(res.value?.dimensions.rise, 0);
  }
  // An option that asks for a count gives way where the stated value is none.
  const chosen = drawModel({ family: "ladder", unseeded: "midpoint", units: { rungs: "" }, fixed: { rungs: 6.5 }, choices: { kind: { options: {
    counted: { limits: { rungs: count } }, measured: { limits: { rungs: { ...count, whole: undefined } } },
  } } } });
  assert.ok(chosen.success);
  assert.deepEqual(chosen.value.provenance.models, { kind: "measured" });
});

test("a stated size that only an option not chosen has is named and left out", (): void => {
  const source = { type: "estimate", reason: "maker" } as const;
  // Each way in which an option can have a size of its own.
  const ways: readonly IAutoMovieModelOption[] = [
    { bands: { arm: { unit: "m", minimum: 1, maximum: 3, source } } },
    { figures: { arm: 2 } },
    { fixed: { arm: 2 } },
    { limits: { arm: { unit: "m", minimum: 0, maximum: null, source: "maker" } } },
    { laws: { arm: { operator: "*", left: 2, right: { dimension: "seat" } } } },
    { choices: { fit: { value: "long", options: { long: { figures: { arm: 2 } } } } } },
  ];
  for (const own of ways) {
    const chair = (value: "stool" | "armchair") => drawModel({
      family: "chair", units: { seat: "m", arm: "m", reach: "m" }, fixed: { seat: 1, arm: 2 },
      laws: { reach: { operator: "*", left: 2, right: { dimension: "arm" } } },
      choices: { kind: { value, options: { stool: {}, armchair: own } } },
    });
    const stool = chair("stool");
    assert.ok(!stool.success);
    // The reach that reads the arm has no fault of its own.
    assert.deepEqual(stool.errors.map(({ segments, reason }) => [segments, reason]),
      [[["fixed", "arm"], "Only an option that is not chosen has this measurement."]]);
    assert.deepEqual(stool.value?.dimensions, { seat: 1 });
    const armchair = chair("armchair");
    assert.ok(armchair.success);
    assert.deepEqual(armchair.value.dimensions, { arm: 2, reach: 4, seat: 1 });
  }
});

test("seeds spread a size over all of its band, and over all that a row leaves of it", (): void => {
  const seeds: readonly number[] = Array.from({ length: 64 }, (_, seed) => seed);
  const drawn = (key: string, rest: Partial<IAutoMovieModelDraw>): number[] => seeds.map((seed) => {
    const result = drawModel({ ...box, seed, ...rest });
    assert.ok(result.success && !result.warnings);
    return result.value.dimensions[key]!;
  });
  /** Which quarters of a range hold a value. One that misses a quarter by chance does so once in 10^8 draws. */
  const quarters = (sizes: readonly number[], low: number, high: number): number[] => {
    for (const size of sizes) assert.ok(size >= low && size <= high, `${size} lies outside ${low} to ${high}`);
    return [...new Set(sizes.map((size) => Math.min(3, Math.floor(4 * (size - low) / (high - low)))))].sort();
  };
  assert.deepEqual(quarters(drawn("height", {}), 1, 3), [0, 1, 2, 3]);
  // Beside a width of 2.5 m a sum of 4 m leaves 1 to 1.5 m.
  const row = { fixed: { width: 2.5 }, constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "perimeter" }] };
  assert.deepEqual(quarters(drawn("height", row), 1, 1.5), [0, 1, 2, 3]);
  // A count takes both of its ends and every number between them.
  const count = { family: "rack", units: { slots: "" }, laws: {},
    bands: { slots: { unit: "", minimum: 2, maximum: 5, whole: true, source: { type: "estimate", reason: "capacity" } } } } as const;
  assert.deepEqual([...new Set(drawn("slots", count))].sort(), [2, 3, 4, 5]);
});

test("wearer dimensions remain measured through laws, options and unit checks", (): void => {
  const draw: IAutoMovieModelDraw = {
    family: "bracer", units: { radius: "m", diameter: "m", mass: "kg" },
    wearer: { radius: "forearmRadius", mass: "mass" },
    laws: { diameter: { operator: "*", left: 2, right: { dimension: "radius" } } },
  };
  const measurements = { forearmRadius: { value: 0.04, unit: "m" }, mass: { value: 73, unit: "kg" } } as const;
  const result = drawModel(draw, measurements);
  assert.ok(result.success);
  assert.deepEqual(result.value.dimensions, { radius: 0.04, diameter: 0.08, mass: 73 });
  assert.ok(!drawModel(draw).success);
  assert.ok(!drawModel({ ...draw, fixed: { radius: 0.04 } }, measurements).success);
  assert.ok(!drawModel({ ...draw, units: { ...draw.units, mass: "m" } }, measurements).success);
  const result2 = drawModel({ ...draw, seed: 3, choices: { size: { options: {
    measured: {}, other: { fixed: { radius: 0.04 } },
  } } } }, measurements);
  assert.ok(result2.success && result2.value.provenance.models.size === "measured");
  const unknown = drawModel({ ...draw, wearer: { radius: "girth", mass: "mass" } }, measurements);
  assert.ok(!unknown.success);
  assert.match(unknown.errors[0]!.reason, /no measure girth/);
  assert.equal(unknown.value?.dimensions.mass, 73);
});

test("drawModel indexes inactive choice keys once and constrains bands with prepared rows", (): void => {
  let choiceBandReads: number = 0;
  let constraintTermReads: number = 0;
  const units: Record<string, "m"> = {};
  const fixed: Record<string, number> = {};
  const bands: Record<string, IAutoMovieModelBand> = {};
  const choices: Record<string, IAutoMovieModelChoice> = {};
  const source = { type: "estimate" as const, reason: "design" };
  for (let i: number = 0; i < 30; ++i) {
    const key: string = `inactive_${i}`;
    units[key] = "m";
    fixed[key] = 1;
    choices[`ax_${i}`] = {
      value: "off",
      options: {
        off: {},
        on: {
          get bands(): Readonly<Record<string, IAutoMovieModelBand>> {
            ++choiceBandReads;
            return { [key]: { unit: "m", minimum: 0.5, maximum: 2, source } };
          },
        },
      },
    };
  }
  const constraints: IAutoMovieModelConstraint[] = [];
  for (let i: number = 0; i < 20; ++i) {
    const name: string = `b_${i}`;
    units[name] = "m";
    bands[name] = { unit: "m", minimum: 1, maximum: 5, source };
    const rawTerms: Record<string, number> = {};
    for (let j: number = 0; j < 20; ++j) rawTerms[`b_${j}`] = 1;
    constraints.push({
      get terms() {
        ++constraintTermReads;
        return rawTerms;
      },
      maximum: 80,
      reason: `row_${i}`,
    });
  }
  const result = drawModel({
    family: "indexed",
    unseeded: "midpoint",
    units,
    fixed,
    bands,
    choices,
    constraints,
  });
  assert.ok(!result.success);
  assert.equal(result.errors.length, 30);
  for (let i: number = 0; i < 20; ++i) assert.equal(result.value?.dimensions[`b_${i}`], 3);
  // Old inactive() walked all 30 choices for each of 30 inactive keys (~480+ option.bands reads);
  // indexing choice keys once reads option.bands <= 120 times.
  assert.ok(choiceBandReads <= 120, `expected <= 120 choice option.bands reads, got ${choiceBandReads}`);
  // Old constrainDraw read row.terms on every band * row (~8,000+ reads);
  // preparing sorted row terms once reads row.terms <= 80 times.
  assert.ok(constraintTermReads <= 80, `expected <= 80 constraint.terms reads, got ${constraintTermReads}`);
});

test("chooseModelOptions prepares option tables once instead of re-reading options on every backtracking leaf", (): void => {
  let fixedReads: number = 0;
  const units: Record<string, "m"> = { x: "m" };
  const choices: Record<string, IAutoMovieModelChoice> = {};
  const makeFixed = (value: Record<string, number>): IAutoMovieModelOption => ({
    get fixed(): Readonly<Record<string, number>> {
      ++fixedReads;
      return value;
    },
  });
  choices["a0"] = {
    options: {
      bad: makeFixed({ x: 2 }),
      good: makeFixed({ x: 1 }),
    },
  };
  for (let i: number = 1; i <= 6; ++i) {
    const key: string = `k${i}`;
    units[key] = "m";
    choices[`a${i}`] = {
      options: {
        lo: makeFixed({ [key]: 1 }),
        hi: makeFixed({ [key]: 2 }),
      },
    };
  }
  choices["a7"] = {
    options: {
      only: makeFixed({ x: 1 }),
    },
  };
  const result = drawModel({
    family: "backtrack",
    unseeded: "midpoint",
    units,
    choices,
  });
  assert.ok(result.success);
  assert.equal(result.value.provenance.models.a0, "good");
  assert.equal(result.value.dimensions.x, 1);
  // Old conflict() scanned option.fixed across all keys on every leaf (> 1,000 reads);
  // preparing option tables once reads option.fixed <= 64 times.
  assert.ok(fixedReads <= 64, `expected <= 64 option.fixed reads, got ${fixedReads}`);
});

test("open integer constraints narrow strictly, zero-coefficient absent terms keep rows active, and open named limits reject boundary values", (): void => {
  // Whole band [1, 3] with strict upper bound x < 2 must select 1 with no error.
  const upperStrict = drawModel({
    family: "strict-whole",
    unseeded: "midpoint",
    units: { x: "" },
    bands: { x: { unit: "", minimum: 1, maximum: 3, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { x: 1 }, maximum: 2, open: "maximum", reason: "below two" }],
  });
  assert.ok(upperStrict.success);
  assert.equal(upperStrict.value.dimensions.x, 1);

  // Reversed sign: -x > -2 (equivalent to x < 2) must also select 1.
  const negStrict = drawModel({
    family: "strict-whole-neg",
    unseeded: "midpoint",
    units: { x: "" },
    bands: { x: { unit: "", minimum: 1, maximum: 3, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { x: -1 }, minimum: -2, open: "minimum", reason: "above neg two" }],
  });
  assert.ok(negStrict.success);
  assert.equal(negStrict.value.dimensions.x, 1);

  // Zero-coefficient absent optional term must not disable the constraint row during band sampling.
  const zeroAbsentSampled = drawModel({
    family: "zero-coeff-band",
    unseeded: "midpoint",
    units: { x: "", opt: "" },
    bands: { x: { unit: "", minimum: 1, maximum: 3, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { x: 1, opt: 0 }, maximum: 1, reason: "cap at one" }],
  });
  assert.ok(zeroAbsentSampled.success);
  assert.equal(zeroAbsentSampled.value.dimensions.x, 1);

  // Positive control: non-zero absent optional term disables the row so midpoint 2 is drawn.
  const nonzeroAbsent = drawModel({
    family: "nonzero-coeff-band",
    unseeded: "midpoint",
    units: { x: "", opt: "" },
    bands: { x: { unit: "", minimum: 1, maximum: 3, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { x: 1, opt: 1 }, maximum: 1, reason: "cap at one" }],
  });
  assert.ok(nonzeroAbsent.success);
  assert.equal(nonzeroAbsent.value.dimensions.x, 2);

  // Zero-coefficient absent optional term must not disable the constraint row on fixed check.
  const zeroAbsent = drawModel({
    family: "zero-coeff",
    units: { width: "m", opt: "m" },
    fixed: { width: 3 },
    constraints: [{ terms: { width: 1, opt: 0 }, maximum: 2, reason: "width cap" }],
  });
  assert.ok(!zeroAbsent.success);
  assert.deepEqual(zeroAbsent.errors.map(({ segments }) => segments), [["constraints", 0]]);

  // Closed named limit with a loose interior value must NOT re-evaluate the dependent law for rounding.
  let lawReads: number = 0;
  const looseClosed = drawModel({
    family: "loose-closed",
    units: { base: "m", val: "m", twice: "m" },
    fixed: { base: 1, val: 5 },
    laws: {
      twice: {
        operator: "*",
        left: 2,
        right: {
          get dimension(): string {
            ++lawReads;
            return "base";
          },
        },
      },
    },
    limits: { val: { unit: "m", minimum: "twice", maximum: null, source: "clearance" } },
  });
  assert.ok(looseClosed.success);
  assert.equal(lawReads, 1, `expected 1 law evaluation on loose interior closed limit, got ${lawReads}`);

  // Named open minimum limit rejects the boundary and slightly below, while accepting strictly above.
  const openNamed = (val: number) => drawModel({
    family: "open-named",
    units: { base: "m", val: "m" },
    fixed: { base: 1, val },
    limits: { val: { unit: "m", minimum: "base", maximum: null, open: "minimum", source: "clearance" } },
  });
  assert.ok(!openNamed(1).success);
  assert.ok(!openNamed(1 - Number.EPSILON / 2).success);
  assert.ok(openNamed(1 + 1e-6).success);
});

test("solves narrow positive brackets below global width floors without declaring impossibility (#8181)", () => {
  for (const s of [Math.pow(2, -44), Math.pow(2, -45)]) {
    const exact: number = (21 * s) / 64;
    const target: number = exact * exact;
    const solved = drawModel({
      family: "narrow-root",
      units: { x: "" },
      laws: {
        x: {
          type: "solve",
          minimum: 0,
          maximum: s,
          measure: {
            operator: "*",
            left: { dimension: "x" },
            right: { dimension: "x" },
          },
          value: target,
        },
      },
    });
    assert.ok(solved.success, `s=${s}: ${JSON.stringify(solved)}`);
    const got: number = solved.value.dimensions.x!;
    assert.ok(
      Math.abs(got * got - target) <= 1e-9 * Math.max(1, target),
      `s=${s} got=${got} exact=${exact}`,
    );
    assert.ok(Math.abs(got - exact) <= 1e-6 * s, `s=${s} got=${got} exact=${exact}`);
  }
});

test("bounds draw constraints, arithmetic domains and solve brackets by derived rounding while scaling linearly (#8242)", (): void => {
  // R3: band [0.1, 0.2] with other size 0.9 and x + y <= 1 must accept 0.1 with zero findings.
  const r3 = drawModel({
    family: "r3-closed",
    unseeded: "midpoint",
    units: { x: "m", y: "m" },
    fixed: { y: 0.9 },
    bands: { x: { unit: "m", minimum: 0.1, maximum: 0.2, source: { type: "estimate", reason: "span" } } },
    constraints: [{ terms: { x: 1, y: 1 }, maximum: 1, reason: "fits unit" }],
  });
  assert.ok(r3.success, JSON.stringify(r3));
  assert.equal(r3.value.dimensions.x, 0.1);

  // R3 negative controls: genuine miss and strict equality must both fail.
  const r3Miss = drawModel({
    family: "r3-miss",
    unseeded: "midpoint",
    units: { x: "m", y: "m" },
    fixed: { y: 0.9 },
    bands: { x: { unit: "m", minimum: 0.100001, maximum: 0.2, source: { type: "estimate", reason: "span" } } },
    constraints: [{ terms: { x: 1, y: 1 }, maximum: 1, reason: "fits unit" }],
  });
  assert.ok(!r3Miss.success);
  const r3Strict = drawModel({
    family: "r3-strict",
    unseeded: "midpoint",
    units: { x: "m", y: "m" },
    fixed: { y: 0.9 },
    bands: { x: { unit: "m", minimum: 0.1, maximum: 0.2, source: { type: "estimate", reason: "span" } } },
    constraints: [{ terms: { x: 1, y: 1 }, maximum: 1, open: "maximum", reason: "strictly below unit" }],
  });
  assert.ok(!r3Strict.success);

  // R4: whole band [3, 5] with 0.1 * n <= 0.3 must accept 3 (and reversed sign -0.1 * n >= -0.3).
  const r4 = drawModel({
    family: "r4-whole",
    unseeded: "midpoint",
    units: { n: "" },
    bands: { n: { unit: "", minimum: 3, maximum: 5, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { n: 0.1 }, maximum: 0.3, reason: "three tenths" }],
  });
  assert.ok(r4.success, JSON.stringify(r4));
  assert.equal(r4.value.dimensions.n, 3);
  const r4Neg = drawModel({
    family: "r4-whole-neg",
    unseeded: "midpoint",
    units: { n: "" },
    bands: { n: { unit: "", minimum: 3, maximum: 5, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { n: -0.1 }, minimum: -0.3, reason: "three tenths reversed" }],
  });
  assert.ok(r4Neg.success, JSON.stringify(r4Neg));
  assert.equal(r4Neg.value.dimensions.n, 3);
  const r4Strict = drawModel({
    family: "r4-strict",
    unseeded: "midpoint",
    units: { n: "" },
    bands: { n: { unit: "", minimum: 3, maximum: 5, whole: true, source: { type: "estimate", reason: "count" } } },
    constraints: [{ terms: { n: 0.1 }, maximum: 0.3, open: "maximum", reason: "strictly below three tenths" }],
  });
  assert.ok(!r4Strict.success);

  // P11: 8 and 16 banded terms in one row must stay <= 3K band-extrema visits.
  for (const k of [8, 16] as const) {
    let bandReads: number = 0;
    const units: Record<string, "m"> = {};
    const bands: Record<string, IAutoMovieModelBand> = {};
    const terms: Record<string, number> = {};
    for (let i: number = 0; i < k; ++i) {
      const key: string = `d${String(i).padStart(2, "0")}`;
      units[key] = "m";
      terms[key] = 1;
      bands[key] = {
        unit: "m",
        get minimum(): number {
          ++bandReads;
          return 0.1;
        },
        maximum: 0.5,
        source: { type: "estimate", reason: "slot" },
      };
    }
    const res = drawModel({
      family: `p11-${k}`,
      unseeded: "midpoint",
      units,
      bands,
      constraints: [{ terms, maximum: k * 0.25, reason: "sum cap" }],
    });
    assert.ok(res.success, JSON.stringify(res));
    // narrowed() + suffix preparation + band loop itself stay strictly linear;
    // the quadratic O(K^2) scan would do >= K*(K-1) + 4K reads (>= 88 at K=8, >= 304 at K=16).
    const baseReadsPerBand: number = 5;
    assert.ok(
      bandReads <= (baseReadsPerBand + 3) * k,
      `K=${k}: expected linear band reads <= ${(baseReadsPerBand + 3) * k}, got ${bandReads}`,
    );
  }

  // R7: solve bracket from derived 0.1 + 0.2 to 0.3 collapses within rounding and verifies original law,
  // whereas an inverted literal bracket is rejected.
  const r7 = drawModel({
    family: "r7-solve",
    units: { x: "m" },
    laws: {
      x: {
        type: "solve",
        minimum: { operator: "+", left: 0.1, right: 0.2 },
        maximum: 0.3,
        measure: { operator: "*", left: { dimension: "x" }, right: 2 },
        value: 0.6,
      },
    },
  });
  assert.ok(r7.success, JSON.stringify(r7));
  assert.ok(Math.abs(r7.value.dimensions.x! - 0.3) <= 1e-15);
  const r7Literal = drawModel({
    family: "r7-literal",
    units: { x: "m" },
    laws: {
      x: {
        type: "solve",
        minimum: 0.30000000000000004,
        maximum: 0.3,
        measure: { operator: "*", left: { dimension: "x" }, right: 2 },
        value: 0.6,
      },
    },
  });
  assert.ok(!r7Literal.success);

  // R8: sqrt cancellation 0.3 - (0.1 + 0.2) and acos/asin of (0.1 * 3 / 0.3) clamp within derived rounding,
  // while bare invalid literals and genuine arithmetic misses stay refused.
  const r8 = drawModel({
    family: "r8-domains",
    units: { a: "m", b: "m", c: "m", root: "m", angCos: "degrees", angSin: "degrees" },
    fixed: { a: 0.1, b: 0.2, c: 0.3 },
    laws: {
      root: {
        function: "sqrt",
        of: {
          operator: "*",
          left: 1,
          right: {
            operator: "-",
            left: { operator: "*", left: { dimension: "c" }, right: { dimension: "c" } },
            right: {
              operator: "*",
              left: { operator: "+", left: { dimension: "a" }, right: { dimension: "b" } },
              right: { operator: "+", left: { dimension: "a" }, right: { dimension: "b" } },
            },
          },
        },
      },
      angCos: {
        function: "acos",
        of: {
          operator: "/",
          left: { operator: "*", left: { dimension: "a" }, right: 3 },
          right: { dimension: "c" },
        },
      },
      angSin: {
        function: "asin",
        of: {
          operator: "/",
          left: { operator: "*", left: { dimension: "a" }, right: 3 },
          right: { dimension: "c" },
        },
      },
    },
  });
  assert.ok(r8.success, JSON.stringify(r8));
  assert.equal(r8.value.dimensions.root, 0);
  assert.equal(r8.value.dimensions.angCos, 0);
  assert.equal(r8.value.dimensions.angSin, 90);

  const r8Bad = drawModel({
    family: "r8-literal-refusal",
    units: { litSqrt: "", litAcos: "degrees", badArith: "degrees" },
    laws: {
      litSqrt: { function: "sqrt", of: -1e-16 },
      litAcos: { function: "acos", of: 1.0000000000000002 },
      badArith: {
        function: "acos",
        of: {
          operator: "+",
          left: { operator: "/", left: { operator: "*", left: 0.1, right: 3 }, right: 0.3 },
          right: 1e-12,
        },
      },
    },
  });
  assert.ok(!r8Bad.success);
  assert.deepEqual(
    r8Bad.errors.map((e) => e.segments),
    [["laws", "badArith"], ["laws", "litAcos"], ["laws", "litSqrt"]],
  );
});

test("resolveDraw reads each band preset once, prunes conflicting prefixes across N vs 2N irrelevant axes, and handles shared options across fixed and varying contexts", (): void => {
  const source = { type: "estimate" as const, reason: "design" };

  // 1. Single modelBand read per band/preset while retaining malformed-source findings.
  for (const count of [8, 16]) {
    let valueReads: number = 0;
    const units: Record<string, "m"> = {};
    const bands: Record<string, IAutoMovieModelDraw["bands"] extends Readonly<Record<string, infer V>> | undefined ? V : never> = {};
    for (let i: number = 0; i < count; ++i) {
      const key: string = `p_${String(i).padStart(2, "0")}`;
      units[key] = "m";
      bands[key] = {
        unit: "m",
        source,
        get value(): number {
          ++valueReads;
          return 1 + i * 0.1;
        },
      };
    }
    const res = AutoMovieGeometryModel.resolveDraw({ family: "presets", units, bands, seed: 1 });
    assert.ok(res.success);
    assert.equal(valueReads, count);
  }
  const malformed = AutoMovieGeometryModel.resolveDraw({
    family: "malformed-preset",
    units: { span: "m" },
    bands: { span: { unit: "m", value: 1.5, source: { type: "estimate", reason: "" } } },
    seed: 1,
  });
  assert.ok(!malformed.success);
  assert.equal(malformed.value?.dimensions.span, 1.5);

  // 2. Incompatible first choice + mandatory last choice around N=8 vs 2N=16 irrelevant binary axes:
  //    descent must backjump past unrelated binary axes instead of enumerating 2^N combinations.
  for (const axisCount of [8, 16]) {
    const runFamily = (lastLimitMax: number, depTouch: boolean) => {
      let lastLookups: number = 0;
      const units: Record<string, "m"> = { shared: "m" };
      const choices: Record<string, IAutoMovieModelChoice> = {
        a_first: {
          options: {
            bad: { fixed: { shared: 10 } },
            good: { fixed: { shared: 2 } },
          },
        },
      };
      for (let i: number = 0; i < axisCount; ++i) {
        const ax: string = `m_${String(i).padStart(2, "0")}`;
        const dim: string = `d_${String(i).padStart(2, "0")}`;
        units[dim] = "m";
        choices[ax] = {
          options: {
            lo: { fixed: { [dim]: 1 } },
            hi: depTouch && i === axisCount - 1
              ? { fixed: { [dim]: 2, shared: 10 } }
              : { fixed: { [dim]: 2 } },
          },
        };
      }
      const lastOpt: IAutoMovieModelOption = {
        limits: { shared: { minimum: 0, maximum: lastLimitMax, unit: "m", source } },
      };
      choices.z_last = {
        value: "only",
        options: {
          get only(): IAutoMovieModelOption {
            ++lastLookups;
            return lastOpt;
          },
        },
      };
      const out = AutoMovieGeometryModel.resolveDraw({
        family: "prune",
        units,
        choices,
        unseeded: "midpoint",
      });
      return { out, lastLookups };
    };

    const normal = runFamily(5, false);
    assert.ok(normal.out.success, JSON.stringify(normal.out));
    assert.equal(normal.out.value.provenance.models.a_first, "good");
    // Setup reads z_last once in collect; descent must touch it O(1) times (<= 8), never 2^axisCount.
    assert.ok(normal.lastLookups <= 8, `excessive lookups ${normal.lastLookups} for N=${axisCount}`);

    // Editing the last choice's limit changes the winner to "bad" (first eligible option).
    const widened = runFamily(12, false);
    assert.ok(widened.out.success, JSON.stringify(widened.out));
    assert.equal(widened.out.value.provenance.models.a_first, "bad");
    assert.ok(widened.lastLookups <= 8, `excessive lookups ${widened.lastLookups} for N=${axisCount}`);

    // True dependency control: an intermediate axis touching `shared` must still be explored.
    const depUnits: Record<string, "m"> = { shared: "m", pad: "m" };
    const depChoices: Record<string, IAutoMovieModelChoice> = {
      a_first: {
        options: {
          needFix: { limits: { shared: { minimum: 0, maximum: 5, required: true, unit: "m", source } } },
          z_fallback: { fixed: { shared: 1 } },
        },
      },
      m_mid: {
        options: {
          none: { fixed: { pad: 1 } },
          supply: { fixed: { shared: 3, pad: 2 } },
        },
      },
    };
    const dep = AutoMovieGeometryModel.resolveDraw({
      family: "dep",
      units: depUnits,
      choices: depChoices,
      unseeded: "midpoint",
    });
    assert.ok(dep.success, JSON.stringify(dep));
    assert.equal(dep.value.provenance.models.a_first, "needFix");
    assert.equal(dep.value.provenance.models.m_mid, "supply");
    assert.equal(dep.value.dimensions.shared, 3);
  }

  // 3. Shared option object visited first under a fixed axis and then under a varying axis
  //    must still register its variable keys for eligibility checking.
  const sharedOpt: IAutoMovieModelOption = {
    limits: { span: { minimum: 2, maximum: 4, unit: "m", source } },
  };
  const sharedDraw = AutoMovieGeometryModel.resolveDraw({
    family: "shared-opt",
    units: { span: "m" },
    fixed: { span: 1 },
    choices: {
      a_fixed: { value: "keep", options: { keep: {}, unused: sharedOpt } },
      b_varies: { options: { a_restricted: sharedOpt, open: { fixed: { span: 1 } } } },
    },
    unseeded: "midpoint",
  });
  assert.ok(sharedDraw.success, JSON.stringify(sharedDraw));
  assert.equal(sharedDraw.value.provenance.models.b_varies, "open");
});
