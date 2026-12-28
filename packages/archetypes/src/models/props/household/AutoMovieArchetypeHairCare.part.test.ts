import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHairCare as HairCare } from "./AutoMovieArchetypeHairCare";

/** One replacement covers the field. All other physical cells stay present and transparent. */
function drawnPins(
  plain: IAutoMovieModelPublication.IRest,
  drawn: IAutoMovieModelPublication.IRest,
  count: number,
  head: "paddle" | "round",
): number {
  const clear = new Set(drawn.materials.filter(({ opacity }) => opacity === 0).map(({ id }) => id));
  assert.equal(drawn.parts.length, plain.parts.length);
  const visible = drawn.parts.filter(({ material }) => material === null || !clear.has(material));
  assert.equal(visible.length, 1);
  for (const [index, part] of drawn.parts.entries()) {
    const cell = plain.parts[index]!;
    assert.equal(part.id, cell.id);
    if (part !== visible[0]) assert.deepEqual(part, { ...cell, material: part.material });
  }
  const { geometry } = visible[0]!;
  assert.ok(geometry.type === "mesh");
  const { positions } = geometry.mesh;
  const step = positions.length / count;
  assert.ok(Number.isInteger(step / 3) && step > 0);
  // Each closed bevel has the same vertex count. Recover the centre of every copy
  // from its opposite extrema to check both the row spacing and the turn of each ring.
  const factor = count / (head === "paddle" ? 11 : 32);
  const around = 8 * factor;
  for (let k = 0; k < count; ++k) {
    const angle = 2 * Math.PI * (k % around) / around;
    const column = k < 3 * factor ? 0 : k < 8 * factor ? 1 : 2;
    const inColumn = k - [0, 3, 8][column]! * factor;
    const expected = head === "paddle"
      ? [(column - 1) * 0.021336, (inColumn - ((column === 1 ? 5 : 3) * factor - 1) / 2) * 0.0104, 0]
      : [0.026425 * Math.sin(angle), -0.048 + Math.floor(k / around) * 0.032, 0.026425 * Math.cos(angle)];
    for (let axis = 0; axis < 3; ++axis) {
      let min = Infinity;
      let max = -Infinity;
      for (let i = k * step + axis; i < (k + 1) * step; i += 3) {
        min = Math.min(min, positions[i]!);
        max = Math.max(max, positions[i]!);
      }
      assertNear((min + max) / 2, expected[axis]!, `pin ${k} axis ${axis}`);
    }
  }
  return positions.length / 3;
}

for (const head of ["paddle", "round"] as const) {
  const brush = (factor: number) => HairCare.part(head === "paddle"
    ? { head, bristleField: [3 * factor, 5 * factor, 3 * factor] }
    : { head, rings: 4, ringBristles: 8 * factor });

  test(`the ${head} brush measures one bristle and keeps the envelope's inertia at both details`, () => {
    let forms = 0;
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "partModel.forms") ++forms;
      },
    });
    try {
      let first = 0;
      for (const factor of [1, 2]) {
        const leaf = brush(factor).uses.bristles!.part;
        assert.ok(leaf.type === "leaf");
        const count = factor * (head === "paddle" ? 11 : 32);
        const length = head === "paddle" ? 0.024 : 0.01415;
        const kg = 925 * count * Math.PI * 0.001 ** 2 * length;
        const measured: IAutoMoviePartLeaf = {
          ...leaf, element: { ...leaf.element, weight: { type: "measured", kg } },
        };
        const compile = (id: string, part: IAutoMoviePartLeaf, detail: "low" | "high") => {
          const declaration = A.model(id, A.use(part, { detail }));
          requireArchetypeFixture(compiler.parts.replace([declaration]));
          const ref = { type: "reference", target: "part-model", id } as const;
          const { model } = requireArchetypeFixture(compiler.model.compile(ref));
          const solids = requireArchetypeFixture(compiler.model.product(ref, { type: "solids" }));
          assert.ok(model.properties);
          return { body: model.properties, model, solids };
        };
        forms = 0;
        const low = compile("brush", leaf, "low");
        // Stock is measured analytically. Only a new envelope needs a form.
        assert.equal(forms, factor === 1 || head === "paddle" ? 1 : 0);
        forms = 0;
        const high = compile("brush", leaf, "high");
        const baseline = compile("brush", measured, "low");
        assert.equal(forms, 0);
        assert.deepEqual(high.body, low.body);
        assert.deepEqual(high.solids, low.solids);
        assert.deepEqual(low.solids, baseline.solids);
        assertNear(low.body.mass, kg, "mass of the bristles");
        for (const axis of ["x", "y", "z"] as const)
          assertNear(low.body.centerOfMass[axis], baseline.body.centerOfMass[axis], axis);
        for (const axis of ["xx", "xy", "xz", "yy", "yz", "zz"] as const)
          assertNear(low.body.inertia[axis], baseline.body.inertia[axis], axis);
        const vertices = drawnPins(low.model, high.model, count, head);
        if (factor === 1) first = vertices;
        else assert.equal(vertices, 2 * first);
        const { weight } = leaf.element;
        assert.ok(weight.type === "density");
        assert.equal(weight.kgPerM3, 925);
        assert.equal(weight.stock?.count, count);
        assert.equal(weight.stock?.shape.type, "cylinder");
      }
    } finally {
      compiler.close();
    }
  });

  test(`the ${head} brush declares rows without expanding bristles at low detail`, () => {
    for (const factor of [1, 2]) {
      const leaf = brush(factor).uses.bristles!.part;
      assert.ok(leaf.type === "leaf" && leaf.drawing?.type === "finish");
      assert.equal(leaf.drawing.bodies.length, head === "paddle" ? 3 : 1);
      for (const body of leaf.drawing.bodies) assert.equal(body.repeat?.type, "row");
    }
  });

  test(`the ${head} brush refuses fractional rows even with a whole total`, () => {
    const part = HairCare.part(head === "paddle"
      ? { head, bristleField: [1.5, 2.5] }
      : { head, rings: 3.5, ringBristles: 4 });
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.compile(A.model("brush", A.use(part, { detail: "low" })));
      assert.ok(!result.success);
      const refused = result.errors.filter(({ path }) => path.includes("repeat.count"));
      assert.equal(refused.length, head === "paddle" ? 2 : 1, JSON.stringify(result.errors));
    } finally {
      compiler.close();
    }
  });
}

test("the paddle brush refuses columns that overrun the cushion, including bound spacings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const detail of ["low", "high"] as const) {
      const brush = HairCare.part({ bristleSpacing: { dimension: "pitch" } });
      const compile = (pitch: number) => compiler.model.compile(A.model("brush", A.use(brush, {
        detail, draw: { family: "brush", units: { pitch: "m" }, fixed: { pitch } },
      })));
      requireArchetypeFixture(compile(0.013));
      const result = compile(0.015);
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ reason }) =>
        reason.includes("The longest column of bristles stands on the cushion.")), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});

test("a brush beyond array length stays compact at low detail and refuses excessive drawing work", () => {
  const brush = HairCare.part({ head: "round", rings: 65536, ringBristles: 65536 });
  const pins = brush.uses.bristles!.part;
  assert.ok(pins.type === "leaf");
  const compiler = new AutoMovieCompiler();
  try {
    const low = requireArchetypeFixture(compiler.model.compile(A.model("pins", A.use(pins, { detail: "low" }))));
    assert.ok(low.model.properties);
    assertNear(low.model.properties.mass, 2 ** 32 * 925 * Math.PI * 0.001 ** 2 * 0.01415, "mass of all pins");
    const high = compiler.model.compile(A.model("brush", A.use(brush, { detail: "high" })));
    assert.ok(!high.success);
    assert.ok(high.errors.some(({ reason }) => reason.includes("Drawing work budget")), JSON.stringify(high.errors));
  } finally {
    compiler.close();
  }
});

test("lays a paddle brush on its back with its bristles up", () => {
  assertObjectPart(HairCare.part(), {
    kg: 0.12,
    // Head, half of it as the cushion's rise, and the bristles with their round ends.
    size: [0.0762, 0.018 + 0.009 + 0.014 + 0.001, 0.0986 + 0.13],
    tolerance: 1e-4,
  });
  readObjects({ brush: HairCare.part() }, ({ site }) =>
    assertTriple(site("brush", "bristleFace").at, [0, 0.042, 0.0986 + 0.065], "tips"),
  );
});

test("lays a round brush on its butt and its first ring", () => {
  const brush = HairCare.part({ head: "round" });
  assertObjectPart(brush, { kg: 0.09, tolerance: 1e-4 });
  readObjects({ brush }, ({ site, extent }) => {
    const { at, out } = site("brush", "bristleFace");
    // The face lies on the bristles over the middle of the barrel, square to the brush.
    const [reach, along]: readonly [number, number] = [0.0215 + 0.012, 0.18 - 0.011];
    const [sine, cosine]: readonly [number, number] = [-out[2], out[1]];
    assertTriple(
      at,
      [0, 0.011 + along * sine + reach * cosine, 0.011 + along * cosine - reach * sine],
      "face",
    );
    // The first ring, 12 mm along the barrel, touches the ground with its near edge.
    const ring: number = 0.12 + 0.012 - 0.001 - 0.011;
    assert.ok(Math.abs(0.011 + ring * sine - reach * cosine) < 1e-9);
    assert.ok(Math.abs(extent("brush").min.y) < 1e-4);
  });
});

test("stands a hairdryer on its handle and slides its switch up", () => {
  const dryer = HairCare.part({ kind: "hairdryer" });
  assertObjectPart(dryer, {
    kg: 0.55,
    size: [0.09, 0.13 + 0.09, 0.19 + 0.05],
    tolerance: 1e-4,
  });
  readObjects({ dryer }, ({ site }) => {
    assertTriple(site("dryer", "nozzle").at, [0, 0.175, 0.24], "outlet");
    assertTriple(site("dryer", "nozzle").out, [0, 0, 1], "way of the air");
    const front: number = 0.057 + 0.019 + 0.12 * 0.038;
    assertTriple(site("dryer", "powerSwitchPush").at, [0, 0.0975, front], "switch off");
    assertTriple(
      site("dryer", "powerSwitchPush", { powerSwitch: 0.008 }).at,
      [0, 0.1055, front],
      "switch on",
    );
  });
});

test("gives a hairdryer the motor that its author weighed", () =>
  readObjects(
    {
      light: HairCare.part({ kind: "hairdryer", motorMass: 0.1 }),
      heavy: HairCare.part({ kind: "hairdryer", motorMass: 0.3 }),
    },
    ({ weigh }) => {
      const more: number = weigh("heavy").mass - weigh("light").mass;
      assert.ok(Math.abs(more - 0.2) < 1e-9, `${more} kg more`);
    },
  ));
