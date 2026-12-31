import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDraw,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDraw } from "./assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "./assembly/AutoMovieArchetypePart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function portAt(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"],
): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts };
}

function box(width: number = 0.1): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { base: portAt(0, 0, 0, "base") },
  });
}

function withDraw(family: string, draw: Omit<IAutoMovieModelDraw, "family">): IAutoMovieModelDraw {
  return { family, ...draw };
}

test("limit positive refuses zero and accepts a positive measurement", () => {
  const leaf = box();
  const limit = AutoMovieArchetypeDraw.limitPositive<"length">("m", "The length is above zero.");
  const refused = readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, {
    draw: withDraw("limit-positive-refused", {
      units: { length: "m" },
      fixed: { length: 0 },
      limits: { length: limit },
    }),
  }));
  assert.equal(refused.errors.length, 1);
  const [error] = refused.errors;
  assert.ok(error);
  assert.equal(error.kind, "range");
  assert.equal(error.value, 0);
  assert.ok(error.path.endsWith("length"), error.path);
  assert.ok(error.reason.includes("The length is above zero."), error.reason);

  const accepted = readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, {
    draw: withDraw("limit-positive-accepted", {
      units: { length: "m" },
      fixed: { length: 0.000001 },
      limits: { length: limit },
    }),
  }));
  assert.deepEqual(accepted.errors, []);
});

test("limit count requires a whole count and rejects 2.5 without members", () => {
  const countLimit = AutoMovieArchetypeDraw.limitCount<"pins">(1, "Whole pins.");
  const refused = readPartProducts(compiler, AutoMovieArchetypePart.use(box(), {
    draw: withDraw("limit-count-refused", {
      units: { pins: "" },
      fixed: { pins: 2.5 },
      limits: { pins: countLimit },
    }),
  }));
  assert.equal(refused.errors.length, 1);
  assert.equal(refused.errors[0]!.kind, "range");
  assert.equal(refused.errors[0]!.value, 2.5);
  assert.ok(refused.errors[0]!.path.endsWith("pins"), refused.errors[0]!.path);
  assert.equal(refused.errors[0]!.reason, "Not a whole number, which Whole pins. asks for");
  assert.equal(refused.dimensions?.pins, 0);

  const accepted = readPartProducts(compiler, AutoMovieArchetypePart.use(box(), {
    draw: withDraw("limit-count-accepted", {
      units: { pins: "" },
      fixed: { pins: 2 },
      limits: { pins: countLimit },
    }),
  }));
  assert.deepEqual(accepted.errors, []);

  const grouped = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(box()) },
    joins: {},
    groups: [{
      index: "i",
      count: { name: "pins", value: 2.5, least: 1, reason: "Whole pins." },
      each: { uses: { "pin{i}": { part: box(0.05) } } },
    }],
  });
  const made = readPartProducts(compiler, grouped);
  assert.equal(made.errors.length, 1);
  assert.equal(made.errors[0]!.kind, "range");
  assert.equal(made.errors[0]!.value, 2.5);
  assert.ok(made.errors[0]!.path.endsWith("pins"), made.errors[0]!.path);
  assert.ok(made.solids);
  assert.equal(Object.keys(made.solids).some((id) => id.includes("pin")), false);
});

test("limit angle includes both ends and refuses 0.001 beyond either", () => {
  const leaf = box();
  const limit = AutoMovieArchetypeDraw.limitAngle<"turn">(-30, 60, "The angle stays between its stops.");
  const compile = (turn: number) => readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, {
    draw: withDraw("limit-angle", {
      units: { turn: "degrees" },
      fixed: { turn },
      limits: { turn: limit },
    }),
  }));
  for (const turn of [-30, 60]) assert.deepEqual(compile(turn).errors, []);
  for (const turn of [-30.001, 60.001]) {
    const result = compile(turn);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.kind, "range");
    assert.equal(result.errors[0]!.value, turn);
    assert.ok(result.errors[0]!.path.endsWith("turn"), result.errors[0]!.path);
  }
});
