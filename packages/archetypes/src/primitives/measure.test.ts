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

import {
  AutoMovieArchetypeMeasure,
  AutoMovieArchetypePart,
} from "./index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Expression = IAutoMovieModelDeclaration.IExpression<string>;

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
      material: "wood",
      weight: { type: "measured", kg: 1 },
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

test("measure sums and differences in written order through a compiled block", () => {
  const width = AutoMovieArchetypeMeasure.sum<"width">([0.1, 0.2, 0.3]);
  const height = AutoMovieArchetypeMeasure.difference<"height">(0.5, 0.2);
  const made = readPartProducts(compiler, box(width, height, 1));
  assert.deepEqual(made.errors, []);
  assert.ok(made.bounds);
  assert.ok(nclose(made.bounds.size.x, 0.6, 1e-12));
  assert.ok(nclose(made.bounds.size.y, 0.3, 1e-12));
  assert.ok(nclose(made.bounds.size.z, 1, 1e-12));

  const reversed = readPartProducts(compiler, box(width, AutoMovieArchetypeMeasure.difference<"height">(0.2, 0.5), 1));
  assert.ok(reversed.errors.length >= 1);
  const error = reversed.errors.find(({ path }) => path.endsWith("height"));
  assert.ok(error, JSON.stringify(reversed.errors));
  assert.equal(error.kind, "range");
  assert.equal(error.reason, "Expected a positive height.");
  assert.equal(reversed.errors.some(({ path }) => path.endsWith("width") || path.endsWith("depth")), false);
});

test("measure multiplies, divides and selects extrema through compiled draws", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePart.use(
    box(AutoMovieArchetypeMeasure.product<"scale">([2, 3, { dimension: "scale" }]), 1, 1),
    { draw: draw("measure-product", { units: { scale: "m" }, fixed: { scale: 0.05 } }) },
  ));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds);
  assert.ok(nclose(product.bounds.size.x, 0.3, 1e-12));

  const wrongUnit = readPartProducts(compiler, AutoMovieArchetypePart.use(
    box(AutoMovieArchetypeMeasure.product<"width" | "height">([{ dimension: "width" }, { dimension: "height" }]), 1, 1),
    { draw: draw("measure-product-unit", { units: { width: "m", height: "m" }, fixed: { width: 0.2, height: 0.3 } }) },
  ));
  assert.ok(wrongUnit.errors.length >= 1);
  assert.ok(
    wrongUnit.errors.some(({ reason }) => reason.includes("Expected unit m, received m2.")),
    JSON.stringify(wrongUnit.errors),
  );

  const ratio = readPartProducts(compiler, AutoMovieArchetypePart.use(box(1, 1, 1), {
    draw: draw("measure-ratio", {
      units: { part: "m", whole: "m", ratio: "" },
      fixed: { part: 0.3, whole: 0.6 },
      laws: {
        ratio: AutoMovieArchetypeMeasure.ratio<"part" | "whole" | "ratio">({ dimension: "part" }, { dimension: "whole" }),
      },
    }),
  }));
  assert.deepEqual(ratio.errors, []);
  assert.ok(ratio.dimensions);
  const ratioValue: number | undefined = ratio.dimensions.ratio;
  assert.ok(ratioValue !== undefined && nclose(ratioValue, 0.5, 1e-12));

  const extrema = readPartProducts(compiler, AutoMovieArchetypePart.use(box(1, 1, 1), {
    draw: draw("measure-extrema", {
      units: { lowMiddle: "m", lowLast: "m", highFirst: "m", highLast: "m" },
      laws: {
        lowMiddle: AutoMovieArchetypeMeasure.least<string>([0.3, 0.1, 0.2]),
        lowLast: AutoMovieArchetypeMeasure.least<string>([0.2, 0.3, 0.1]),
        highFirst: AutoMovieArchetypeMeasure.greatest<string>([0.3, 0.1, 0.2]),
        highLast: AutoMovieArchetypeMeasure.greatest<string>([0.1, 0.2, 0.3]),
      },
    }),
  }));
  assert.deepEqual(extrema.errors, []);
  assert.ok(extrema.dimensions);
  assert.ok(nclose(extrema.dimensions.lowMiddle!, 0.1, 1e-12));
  assert.ok(nclose(extrema.dimensions.lowLast!, 0.1, 1e-12));
  assert.ok(nclose(extrema.dimensions.highFirst!, 0.3, 1e-12));
  assert.ok(nclose(extrema.dimensions.highLast!, 0.3, 1e-12));
});

test("measure reports two independent faults in order and keeps a sibling compiled", () => {
  const mount = (x: number): IAutoMoviePartPort => portAt(x, 0, 0, "support");
  const good = box(0.2, 0.3, 0.4);
  const badHeight = box(0.2, AutoMovieArchetypeMeasure.difference<"height">(0.2, 0.4), 0.4);
  const badUnit = box(
    AutoMovieArchetypeMeasure.product<"width" | "height">([{ dimension: "width" }, { dimension: "height" }]),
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
        draw: draw("measure-sibling-unit", { units: { width: "m", height: "m" }, fixed: { width: 0.2, height: 0.3 } }),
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
