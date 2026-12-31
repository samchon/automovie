import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeMeasure } from "./AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Expression = IAutoMovieModelDeclaration.IExpression<string>;
const MATTER = { material: "wood", weight: { type: "measured", kg: 1 } } as const;

function portAt(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"],
): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts };
}

function box(width: Expression, height: Expression, depth: Expression): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      ...MATTER,
    },
    ports: { base: portAt(0, 0, 0, "base") },
  });
}

function draw(
  family: string,
  spec: Omit<IAutoMovieModelDraw, "family">,
): IAutoMovieModelDraw {
  return { family, ...spec };
}

test("measure names quantities and composes arithmetic with literal ratios", () => {
  const named = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(box(AutoMovieArchetypeMeasure.quantity<"width">("width"), 0.3, 0.4), {
      draw: draw("measure-quantity", { units: { width: "m" }, fixed: { width: 0.25 } }),
    }),
  );
  assert.deepEqual(named.errors, []);
  assert.ok(named.bounds);
  assert.ok(nclose(named.bounds.size.x, 0.25, 1e-12));

  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(box(0.2, 0.3, 0.4), {
      draw: draw("measure-arithmetic", {
        units: {
          side: "m", area: "m2", part: "m", whole: "m", share: "",
          literalShare: "", halfLength: "m", total: "m", remaining: "m",
          scaled: "m", low: "m", high: "m", greater: "", smaller: "",
        },
        fixed: { side: 0.2, part: 0.3, whole: 0.6 },
        laws: {
          area: AutoMovieArchetypeMeasure.power(AutoMovieArchetypeMeasure.quantity("side"), 2),
          share: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity("part"), AutoMovieArchetypeMeasure.quantity("whole")),
          literalShare: AutoMovieArchetypeMeasure.ratio(0.3, AutoMovieArchetypeMeasure.quantity("whole")),
          halfLength: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity("whole"), 2),
          total: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity("side"), 0.1, 0.1]),
          remaining: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.quantity("whole"), 0.2),
          scaled: AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.quantity("side"), 3]),
          low: AutoMovieArchetypeMeasure.least([0.3, 0.1, 0.2]),
          high: AutoMovieArchetypeMeasure.greatest([0.3, 0.1, 0.2]),
          greater: AutoMovieArchetypeMeasure.gt(AutoMovieArchetypeMeasure.quantity("side"), 0.1),
          smaller: AutoMovieArchetypeMeasure.gt(AutoMovieArchetypeMeasure.quantity("side"), 0.3),
        },
      }),
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.ok(result.dimensions);
  const d = result.dimensions;
  assert.ok(nclose(d.area!, 0.04, 1e-12));
  assert.ok(nclose(d.share!, 0.5, 1e-12));
  assert.ok(nclose(d.literalShare!, 0.5, 1e-12));
  assert.ok(nclose(d.halfLength!, 0.3, 1e-12));
  assert.ok(nclose(d.total!, 0.4, 1e-12));
  assert.ok(nclose(d.remaining!, 0.4, 1e-12));
  assert.ok(nclose(d.scaled!, 1.2, 1e-12));
  assert.ok(nclose(d.low!, 0.1, 1e-12));
  assert.ok(nclose(d.high!, 0.3, 1e-12));
  assert.equal(d.greater, 1);
  assert.equal(d.smaller, 0);
});

test("measure evaluates unary functions, ordered picks, triangle laws and solves", () => {
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(box(0.2, 0.3, 0.4), {
      draw: draw("measure-relations", {
        units: {
          angle: "degrees", ratio: "", floorInput: "", one: "", rank: "",
          area: "m2", volume: "m3", a: "m", b: "m", length: "m", slope: "degrees",
          sine: "", cosine: "", tangent: "",
          arcsine: "degrees", arccosine: "degrees", arctangent: "degrees",
          roundtrip: "", floored: "", root: "m", cubeRoot: "m", picked: "m",
          diagonal: "m", run: "m", rise: "m", inclination: "degrees",
          across: "m", along: "m", other: "m", shifted: "m", open: "m",
        },
        fixed: {
          angle: 30, ratio: 0.5, floorInput: 2.75, one: 1, rank: 1,
          area: 9, volume: 8, a: 3, b: 4, length: 5, slope: -30,
        },
        laws: {
          sine: AutoMovieArchetypeMeasure.sin(AutoMovieArchetypeMeasure.quantity("angle")),
          cosine: AutoMovieArchetypeMeasure.cos(AutoMovieArchetypeMeasure.quantity("angle")),
          tangent: AutoMovieArchetypeMeasure.tan(AutoMovieArchetypeMeasure.quantity("angle")),
          arcsine: AutoMovieArchetypeMeasure.asin(AutoMovieArchetypeMeasure.quantity("ratio")),
          arccosine: AutoMovieArchetypeMeasure.acos(AutoMovieArchetypeMeasure.quantity("ratio")),
          arctangent: AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.quantity("one")),
          roundtrip: AutoMovieArchetypeMeasure.exp(AutoMovieArchetypeMeasure.ln(AutoMovieArchetypeMeasure.quantity("ratio"))),
          floored: AutoMovieArchetypeMeasure.floor(AutoMovieArchetypeMeasure.quantity("floorInput")),
          root: AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.quantity("area")),
          cubeRoot: AutoMovieArchetypeMeasure.cbrt(AutoMovieArchetypeMeasure.quantity("volume")),
          picked: AutoMovieArchetypeMeasure.ordered({
            by: [0.3, 0.1, 0.2],
            values: [0.7, 0.1, 0.4],
            index: AutoMovieArchetypeMeasure.quantity("rank"),
          }),
          diagonal: AutoMovieArchetypeMeasure.distance(["a", "b"] as const),
          run: AutoMovieArchetypeMeasure.triangle({ type: "projection", length: "length", angle: "slope", axis: "along" }),
          rise: AutoMovieArchetypeMeasure.triangle({ type: "projection", length: "length", angle: "slope", axis: "across" }),
          inclination: AutoMovieArchetypeMeasure.triangle({ type: "inclination", rise: "rise", run: "run" }),
          across: AutoMovieArchetypeMeasure.triangle({ type: "incline", projection: "rise", angle: "inclination", axis: "across" }),
          along: AutoMovieArchetypeMeasure.triangle({ type: "incline", projection: "run", angle: "inclination", axis: "along" }),
          other: AutoMovieArchetypeMeasure.triangle({ type: "run", rise: "rise", angle: "slope" }),
          shifted: AutoMovieArchetypeMeasure.triangle({
            type: "offset",
            distance: "length",
            perpendicular: "run",
            sense: "negative",
          }),
          open: AutoMovieArchetypeMeasure.solve({
            measure: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.quantity("open"), 2]),
            value: 0.6,
            minimum: 0,
            maximum: 1,
          }),
        },
      }),
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.ok(result.dimensions);
  const d = result.dimensions;
  assert.ok(nclose(d.sine!, 0.5, 1e-12));
  assert.ok(nclose(d.cosine!, Math.sqrt(3) / 2, 1e-12));
  assert.ok(nclose(d.tangent!, 1 / Math.sqrt(3), 1e-12));
  assert.ok(nclose(d.arcsine!, 30, 1e-12));
  assert.ok(nclose(d.arccosine!, 60, 1e-12));
  assert.ok(nclose(d.arctangent!, 45, 1e-12));
  assert.ok(nclose(d.roundtrip!, 0.5, 1e-12));
  assert.equal(d.floored, 2);
  assert.ok(nclose(d.root!, 3, 1e-12));
  assert.ok(nclose(d.cubeRoot!, 2, 1e-12));
  assert.ok(nclose(d.picked!, 0.4, 1e-12));
  assert.ok(nclose(d.diagonal!, 5, 1e-12));
  assert.ok(nclose(d.run!, 5 * Math.sqrt(3) / 2, 1e-12));
  assert.ok(nclose(d.rise!, -2.5, 1e-12));
  assert.ok(nclose(d.inclination!, -30, 1e-12));
  assert.ok(nclose(d.across!, 5, 1e-12));
  assert.ok(nclose(d.along!, 5, 1e-12));
  assert.ok(nclose(d.other!, 5 * Math.sqrt(3) / 2, 1e-12));
  assert.ok(nclose(d.shifted!, -2.5, 1e-12));
  assert.ok(nclose(d.open!, 0.3, 1e-12));
});

test("measure reports two independent faults in order and keeps a sibling compiled", () => {
  const mount = (x: number): IAutoMoviePartPort => portAt(x, 0, 0, "support");
  const good = box(0.2, 0.3, 0.4);
  const badHeight = box(0.2, AutoMovieArchetypeMeasure.difference<"height">(0.2, 0.4), 0.4);
  const badUnit = box(
    AutoMovieArchetypeMeasure.product<"width" | "height">([
      AutoMovieArchetypeMeasure.quantity("width"),
      AutoMovieArchetypeMeasure.quantity("height"),
    ]),
    0.3,
    0.4,
  );
  const assembly = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ good: mount(0), badHeight: mount(1), badUnit: mount(2) })),
      good: AutoMovieArchetypePart.use(good),
      badHeight: AutoMovieArchetypePart.use(badHeight),
      badUnit: AutoMovieArchetypePart.use(badUnit, {
        draw: draw("measure-sibling-unit", {
          units: { width: "m", height: "m" },
          fixed: { width: 0.2, height: 0.3 },
        }),
      }),
    },
    joins: {
      goodMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "good"), AutoMovieArchetypePart.ref("good", "base")),
      badHeightMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "badHeight"), AutoMovieArchetypePart.ref("badHeight", "base")),
      badUnitMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "badUnit"), AutoMovieArchetypePart.ref("badUnit", "base")),
    },
  });
  const result = readPartProducts(compiler, assembly);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["range", "range"]);
  assert.ok(result.errors[0]!.reason === "Expected a positive height.");
  assert.ok(result.errors[0]!.path.endsWith("height"), result.errors[0]!.path);
  assert.ok(result.errors[1]!.reason.includes("Expected unit m, received m2."), result.errors[1]!.reason);
  assert.ok(result.solids);
  assert.ok(Object.keys(result.solids).some((id) => id.includes("good")));
});

test("measure preserves invalid ratio and ordered inputs for compiler findings", () => {
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(box(0.2, 0.3, 0.4), {
      draw: draw("measure-faults", {
        units: { part: "m", whole: "m", share: "", pick: "m", rank: "" },
        fixed: { part: 0.3, whole: 0, rank: 4 },
        laws: {
          share: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity("part"), AutoMovieArchetypeMeasure.quantity("whole")),
          pick: AutoMovieArchetypeMeasure.ordered({
            by: [0.2, 0.1],
            values: [0.2, 0.1],
            index: AutoMovieArchetypeMeasure.quantity("rank"),
          }),
        },
      }),
    }),
  );
  assert.ok(result.errors.length >= 1);
  const share = result.errors.find(({ path }) => path.includes("share"));
  assert.ok(share, JSON.stringify(result.errors));
  assert.ok(result.errors.every(({ path }) => path !== undefined));
});
