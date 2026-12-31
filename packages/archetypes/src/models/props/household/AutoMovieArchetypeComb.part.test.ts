import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";

test("stands a comb on its teeth and is held at its spine", () => {
  assertObjectPart(AutoMovieArchetypeComb.part(), { kg: 0.015, size: [0.0035, 0.026, 0.133] });
  readObjects({ comb: AutoMovieArchetypeComb.part() }, ({ site }) => {
    const face = site("comb", "face");
    assertTriple(face.at, [0, 0, 0.0665], "ends of the teeth");
    assertTriple(face.out, [0, -1, 0], "toward the hair");
    assertTriple(face.along, [0, 0, 1], "along the comb");
    // The teeth take 0.6 of the 26 mm.
    assertTriple(site("comb", "grip").at, [0.00175, 0.0156 + 0.0052, 0.0665], "spine");
  });
});

test("weighs a comb without the gaps between its teeth", () =>
  readObjects(
    {
      coarse: AutoMovieArchetypeComb.part({
        length: 0.1,
        width: 0.03,
        thickness: 0.004,
        teeth: 10,
        toothGap: 1,
        toothHeight: 0.02,
        toothThickness: 0.002,
      }),
    },
    ({ weigh }) => {
      const spine: number = 0.004 * 0.01 * 0.1;
      const teeth: number = (0.002 * 0.02 * 0.1 * 10) / 19;
      assert.ok(Math.abs(weigh("coarse").mass - 925 * (spine + teeth)) <= 1e-9);
    },
  ));

for (const count of [8, 16]) {
  const length = (2 * count - 1) * 0.002;
  const sizes = {
    length, teeth: count, toothGap: 1, toothHeight: 0.02, toothThickness: 0.002,
  };

  test(`a comb draws ${count} bevels from one tooth and one contact envelope`, () => {
    const leaf = AutoMovieGeometryModel.expandPartGroups(
      AutoMovieArchetypeComb.part(sizes), (error) => assert.fail(error.reason),
    ).uses.teeth!.part;
    assert.ok(leaf.type === "leaf");
    let forms = 0;
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "partModel.forms") ++forms;
      },
    });
    try {
      const compile = (part: IAutoMoviePartLeaf, detail: "low" | "high") =>
        requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("teeth", AutoMovieArchetypePart.use(part, { detail })))).model;
      const low = compile(leaf, "low");
      assert.equal(forms, 1);
      const high = compile(leaf, "high");
      assert.equal(forms, 1);
      assert.deepEqual(high.properties, low.properties);
      assert.ok(low.properties);
      assertNear(low.properties.mass, 925 * count * (0.002 * 0.002) * 0.02, "teeth mass");
      const explicit = compile({
        ...leaf,
        drawing: AutoMovieArchetypeSketch.group<string>(Array.from({ length: count }, (_, index) => ({
          form: AutoMovieArchetypeSketch.bevel<string>({ width: 0.002, height: 0.02, depth: 0.002, inset: 0.0002 }),
          offset: { x: 0, y: 0, z: index * 0.004 + 0.001 - length / 2 },
        }))),
      }, "high");
      const actual = high.parts[0]!.geometry;
      const expected = explicit.parts[0]!.geometry;
      assert.ok(actual.type === "mesh" && expected.type === "mesh");
      assert.deepEqual(actual.mesh.indices, expected.mesh.indices);
      assert.equal(actual.mesh.positions.length, expected.mesh.positions.length);
      for (const [i, value] of actual.mesh.positions.entries())
        assertNear(value, expected.mesh.positions[i]!, `tooth coordinate ${i}`);
      assert.ok(leaf.drawing?.type === "finish");
      assert.equal(leaf.drawing.bodies.length, 1);
      assert.equal(leaf.drawing.bodies[0]!.repeat?.count, count);
      assert.ok(leaf.element.weight.type === "density");
      assert.equal(leaf.element.weight.kgPerM3, 925);
      assert.equal(leaf.element.weight.stock?.count, count);
    } finally {
      compiler.close();
    }
  });

  test(`a measured comb shares its mass with ${count} teeth in proportion to solid stock`, () => {
    const part = AutoMovieArchetypeComb.part({ ...sizes, kg: 0.01 });
    const teeth = AutoMovieGeometryModel.expandPartGroups(
      part, (error) => assert.fail(error.reason),
    ).uses.teeth!.part;
    assert.ok(teeth.type === "leaf" && teeth.element.weight.type === "allocated");
    const { density } = teeth.element.weight;
    assert.ok(density !== undefined);
    const value = requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(density, {}, {}));
    assertNear(value, 925 * count / (2 * count - 1), "relative density");
    readObjects({ part }, ({ weigh }) => {
      const { mass, centre } = weigh("part");
      const row = count * 0.002 * 0.002 * 0.02;
      const spine = length * 0.0035 * 0.006;
      assertNear(mass, 0.01, "whole comb");
      assertNear(centre[1], (row * 0.01 + spine * 0.023) / (row + spine), "allocated stock");
    });
  });
}

test("a comb refuses fractional teeth before drawing even with a stated mass", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeComb.part({ teeth: 3.5, kg: 0.01 });
    const rejected: unknown[] = [];
    const expanded = AutoMovieGeometryModel.expandPartGroups(part, (error) => rejected.push(error.value));
    assert.deepEqual(rejected, [3.5]);
    assert.equal(Object.hasOwn(expanded.uses, "teeth"), false);
    for (const detail of ["low", "high"] as const) {
      const result = compiler.model.compile(AutoMovieArchetypePart.model("comb", AutoMovieArchetypePart.use(part, { detail })));
      assert.ok(!result.success);
      assert.deepEqual(
        result.errors.map(({ producer, kind, path, value }) => [producer, kind, path, value]),
        [["partModel.bind", "range", "$.root.part.groups[0].count.teeth", 3.5]],
      );
      assert.ok(result.value);
      const { model } = result.value;
      assert.deepEqual(model.parts.map(({ id }) => id), ["spine:spine"]);
      assert.deepEqual(model.affordances.map(({ id }) => id), ["grip"]);
      assert.ok(model.properties);
      assertNear(model.properties.mass, 0.01, "stated comb mass");
    }
  } finally {
    compiler.close();
  }
});
