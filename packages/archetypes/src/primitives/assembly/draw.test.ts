import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelEquation,
  IAutoMovieModelLimit,
  IAutoMovieModelRelation,
  IAutoMovieModelSource,
  IAutoMovieModelUnknown,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDraw } from "./AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;

const SOURCE: IAutoMovieModelSource = {
  type: "estimate",
  reason: "test fixture band",
};

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function port(): IAutoMoviePartPort {
  return { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" };
}

function sized(width: Expression): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { base: port() },
  });
}

function read<Dimension extends string, Choices extends object>(
  draw: IAutoMovieModelDraw<Dimension, Choices>,
  part: IAutoMoviePartLeaf = sized({ dimension: "width" }),
) {
  return readPartProducts(compiler, AutoMovieArchetypePart.use(part, { draw }));
}

test("draw constructors preserve ordinary nodes, symbolic measures and faulty values", () => {
  const band: IAutoMovieModelBand = AutoMovieArchetypeDraw.band("m", 0.2, 0.4, SOURCE);
  assert.deepEqual(band, { minimum: 0.2, maximum: 0.4, unit: "m", source: SOURCE });
  const symbolicBand = AutoMovieArchetypeDraw.band(
    "m",
    { operator: "+", left: 0.1, right: 0.1 },
    { operator: "*", left: 0.2, right: 2 },
    SOURCE,
    { whole: true },
  );
  assert.deepEqual(symbolicBand.minimum, { operator: "+", left: 0.1, right: 0.1 });
  assert.deepEqual(symbolicBand.maximum, { operator: "*", left: 0.2, right: 2 });
  assert.equal(symbolicBand.whole, true);
  assert.deepEqual(AutoMovieArchetypeDraw.band("m", 2, 1, SOURCE), {
    minimum: 2,
    maximum: 1,
    unit: "m",
    source: SOURCE,
  });

  assert.deepEqual(AutoMovieArchetypeDraw.value("m", 0.5, SOURCE, { whole: true }), {
    value: 0.5,
    unit: "m",
    source: SOURCE,
    whole: true,
  });
  assert.deepEqual(AutoMovieArchetypeDraw.value("m", 0.5, SOURCE), {
    value: 0.5,
    unit: "m",
    source: SOURCE,
  });

  const rows = { a: { width: 1.2 }, b: {}, c: { width: 1.6 } };
  assert.deepEqual(AutoMovieArchetypeDraw.across(rows, "width", SOURCE, { least: 1.1, most: 1.7 }), {
    rows,
    dimension: "width",
    unit: "m",
    source: SOURCE,
    least: 1.1,
    most: 1.7,
  });

  const option: IAutoMovieModelChoice<"width", "narrow" | "wide"> = AutoMovieArchetypeDraw.choice<
    "width",
    "narrow" | "wide"
  >({
    value: "wide",
    options: {
      narrow: { fixed: { width: 0.2 } },
      wide: { fixed: { width: 0.4 } },
    },
  });
  assert.equal(option.value, "wide");
  assert.deepEqual(option.options.wide, { fixed: { width: 0.4 } });

  const clause = AutoMovieArchetypeDraw.clause<"width">({
    enabled: { operator: ">", left: 1, right: 0 },
    fixed: { width: 0.3 },
  });
  assert.deepEqual(clause.enabled, { operator: ">", left: 1, right: 0 });
  assert.deepEqual(clause.fixed, { width: 0.3 });

  const constraint = AutoMovieArchetypeDraw.constraint<"width" | "height">({
    terms: { width: 1, height: -1 },
    minimum: 0,
    reason: "Width reaches the height.",
  });
  assert.deepEqual(constraint.terms, { width: 1, height: -1 });
  assert.equal(constraint.reason, "Width reaches the height.");

  const unknown: IAutoMovieModelUnknown = AutoMovieArchetypeDraw.unknown({
    id: "reach",
    min: 0.1,
    max: 0.5,
    start: 0.2,
  });
  assert.deepEqual(unknown, { id: "reach", min: 0.1, max: 0.5, start: 0.2 });
  assert.deepEqual(AutoMovieArchetypeDraw.unknown({ id: "bad", min: 0.5, max: 0.1 }), {
    id: "bad",
    min: 0.5,
    max: 0.1,
  });

  const equation: IAutoMovieModelEquation = AutoMovieArchetypeDraw.equation({
    type: "distance",
    of: { part: null },
    from: { part: "post" },
    distance: 0.2,
  });
  assert.deepEqual(equation, {
    type: "distance",
    of: { part: null },
    from: { part: "post" },
    distance: 0.2,
  });

  const relation: IAutoMovieModelRelation<"lid" | "body"> = AutoMovieArchetypeDraw.relation({
    type: "apart",
    things: ["lid"],
    from: ["body"],
    distance: 0.001,
    poses: [[{ joint: "lid", at: [0] }]],
  });
  assert.deepEqual(relation, {
    type: "apart",
    things: ["lid"],
    from: ["body"],
    distance: 0.001,
    poses: [[{ joint: "lid", at: [0] }]],
  });

  const fit = AutoMovieArchetypeDraw.fit({
    parts: ["pin", "hole"],
    contact: { x: 0, y: 1, z: 0 },
  });
  assert.deepEqual(fit.parts, ["pin", "hole"]);
  assert.deepEqual(fit.contact, { x: 0, y: 1, z: 0 });

  assert.deepEqual(AutoMovieArchetypeDraw.limitPositive<"width">("m", "Positive width."), {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Positive width.",
  });
  assert.deepEqual(AutoMovieArchetypeDraw.limitCount<"pins">(1, "Whole pins.", 3), {
    required: true,
    minimum: 1,
    maximum: 3,
    whole: true,
    unit: "",
    source: "Whole pins.",
  });
  assert.deepEqual(AutoMovieArchetypeDraw.limitAngle<"turn">(-30, 60, "Bounded turn."), {
    required: true,
    minimum: -30,
    maximum: 60,
    unit: "degrees",
    source: "Bounded turn.",
  });
  const range: IAutoMovieModelLimit<"width"> = AutoMovieArchetypeDraw.limitRange<"width">(
    "m",
    0.2,
    0.4,
    SOURCE,
    { open: "both", required: true },
  );
  assert.deepEqual(range, {
    minimum: 0.2,
    maximum: 0.4,
    unit: "m",
    source: SOURCE,
    open: "both",
    required: true,
  });
  assert.deepEqual(AutoMovieArchetypeDraw.limitRange("m", 2, 1, "Reversed."), {
    minimum: 2,
    maximum: 1,
    unit: "m",
    source: "Reversed.",
  });

  const draw: IAutoMovieModelDraw<"width"> = AutoMovieArchetypeDraw.draw<"width">({
    family: "fixture",
    units: { width: "m" },
    seed: 3,
    fixed: { width: -0.1 },
    bands: { width: band },
  });
  assert.equal(draw.family, "fixture");
  assert.equal(draw.seed, 3);
  assert.deepEqual(draw.fixed, { width: -0.1 });
  assert.deepEqual(draw.bands?.width, band);
});

test("draw bands, values and observations resolve through compiled part dimensions", () => {
  const banded = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "banded",
    units: { width: "m" },
    bands: { width: AutoMovieArchetypeDraw.band("m", 0.2, 0.4, SOURCE) },
    fixed: { width: 0.3 },
    limits: { width: AutoMovieArchetypeDraw.limitPositive<"width">("m", "Positive width.") },
  }));
  assert.deepEqual(banded.errors, []);
  assert.ok(banded.bounds !== null);
  assert.ok(nclose(banded.bounds.size.x, 0.3, 1e-12));

  const valued = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "valued",
    units: { width: "m" },
    bands: { width: AutoMovieArchetypeDraw.value("m", 0.25, SOURCE) },
  }));
  assert.deepEqual(valued.errors, []);
  assert.ok(valued.bounds !== null);
  assert.ok(nclose(valued.bounds.size.x, 0.25, 1e-12));

  const observed = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "observed",
    unseeded: "midpoint",
    units: { width: "m" },
    bands: {
      width: AutoMovieArchetypeDraw.across<"width">({ a: { width: 0.2 }, b: { width: 0.4 } }, "width", SOURCE),
    },
  }));
  assert.deepEqual(observed.errors, []);
  assert.ok(observed.bounds !== null);
  assert.ok(nclose(observed.bounds.size.x, 0.3, 1e-12));

  const reversed = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "reversed-band",
    units: { width: "m" },
    bands: { width: AutoMovieArchetypeDraw.band("m", 0.4, 0.2, SOURCE) },
    fixed: { width: 0.3 },
  }));
  assert.ok(reversed.errors.some(({ path }) => path.includes("width")), JSON.stringify(reversed.errors));
});

test("draw choices, clauses and constraints select and check compiled dimensions", () => {
  const chosen = read(AutoMovieArchetypeDraw.draw<"width", { kind: "narrow" | "wide" }>({
    family: "chosen",
    units: { width: "m" },
    choices: {
      kind: AutoMovieArchetypeDraw.choice<"width", "narrow" | "wide">({
        value: "wide",
        options: {
          narrow: { fixed: { width: 0.2 } },
          wide: { fixed: { width: 0.4 } },
        },
      }),
    },
  }));
  assert.deepEqual(chosen.errors, []);
  assert.ok(chosen.bounds !== null);
  assert.ok(nclose(chosen.bounds.size.x, 0.4, 1e-12));

  const clause = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "clause",
    units: { width: "m" },
    clauses: [
      AutoMovieArchetypeDraw.clause<"width">({ enabled: 0, fixed: { width: 0.4 } }),
      AutoMovieArchetypeDraw.clause<"width">({ enabled: 1, fixed: { width: 0.3 } }),
    ],
  }));
  assert.deepEqual(clause.errors, []);
  assert.ok(clause.bounds !== null);
  assert.ok(nclose(clause.bounds.size.x, 0.3, 1e-12));

  const accepted = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "constraint-ok",
    units: { width: "m" },
    fixed: { width: 0.3 },
    constraints: [
      AutoMovieArchetypeDraw.constraint<"width">({
        terms: { width: 1 },
        minimum: 0.2,
        maximum: 0.4,
        reason: "Width stays inside its limits.",
      }),
    ],
  }));
  assert.deepEqual(accepted.errors, []);

  const refused = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "constraint-refused",
    units: { width: "m" },
    fixed: { width: 0.3 },
    constraints: [
      AutoMovieArchetypeDraw.constraint<"width">({
        terms: { width: 1 },
        minimum: 0.5,
        reason: "Width stays above its lower limit.",
      }),
    ],
  }));
  assert.ok(refused.errors.some(({ path, reason }) =>
    path.includes("constraints[0]") && reason.includes("Width stays above its lower limit."),
  ), JSON.stringify(refused.errors));
});

test("draw limits report range findings and keep accepted authored values", () => {
  const positiveRefused = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "limit-positive-refused",
    units: { width: "m" },
    fixed: { width: 0 },
    limits: { width: AutoMovieArchetypeDraw.limitPositive<"width">("m", "Positive width.") },
  }));
  assert.ok(positiveRefused.errors.some(({ kind, path, value }) =>
    kind === "range" && path.endsWith("width") && value === 0), JSON.stringify(positiveRefused.errors));
  const positiveAccepted = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "limit-positive-accepted",
    units: { width: "m" },
    fixed: { width: 0.000001 },
    limits: { width: AutoMovieArchetypeDraw.limitPositive<"width">("m", "Positive width.") },
  }));
  assert.deepEqual(positiveAccepted.errors, []);

  const countRefused = read(AutoMovieArchetypeDraw.draw<"pins">({
    family: "limit-count-refused",
    units: { pins: "" },
    fixed: { pins: 2.5 },
    limits: { pins: AutoMovieArchetypeDraw.limitCount<"pins">(1, "Whole pins.", 3) },
  }), sized(0.1));
  assert.ok(countRefused.errors.some(({ kind, path, value }) =>
    kind === "range" && path.endsWith("pins") && value === 2.5), JSON.stringify(countRefused.errors));
  const countAccepted = read(AutoMovieArchetypeDraw.draw<"pins">({
    family: "limit-count-accepted",
    units: { pins: "" },
    fixed: { pins: 2 },
    limits: { pins: AutoMovieArchetypeDraw.limitCount<"pins">(1, "Whole pins.", 3) },
  }), sized(0.1));
  assert.deepEqual(countAccepted.errors, []);

  const angleRefused = read(AutoMovieArchetypeDraw.draw<"turn">({
    family: "limit-angle-refused",
    units: { turn: "degrees" },
    fixed: { turn: 60.001 },
    limits: { turn: AutoMovieArchetypeDraw.limitAngle<"turn">(-30, 60, "Bounded turn.") },
  }), sized(0.1));
  assert.ok(angleRefused.errors.some(({ kind, path, value }) =>
    kind === "range" && path.endsWith("turn") && value === 60.001), JSON.stringify(angleRefused.errors));

  const rangeRefused = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "limit-range-refused",
    units: { width: "m" },
    fixed: { width: 0.2 },
    limits: {
      width: AutoMovieArchetypeDraw.limitRange<"width">("m", 0.2, 0.4, "Open width range.", { open: "both" }),
    },
  }));
  assert.ok(rangeRefused.errors.some(({ kind, path, value }) =>
    kind === "range" && path.endsWith("width") && value === 0.2), JSON.stringify(rangeRefused.errors));
  const rangeAccepted = read(AutoMovieArchetypeDraw.draw<"width">({
    family: "limit-range-accepted",
    units: { width: "m" },
    fixed: { width: 0.3 },
    limits: {
      width: AutoMovieArchetypeDraw.limitRange<"width">("m", 0.2, 0.4, "Open width range.", { open: "both" }),
    },
  }));
  assert.deepEqual(rangeAccepted.errors, []);
});
