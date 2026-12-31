import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHairCare } from "./AutoMovieArchetypeHairCare";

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
  const brush = (factor: number) => AutoMovieArchetypeHairCare.part(head === "paddle"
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
          const declaration = AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part, { detail }));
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
        // Keep every authored count in the stock expression. The mass and the drawn
        // pin centres above independently check the number the compiler reads.
        assert.deepEqual(weight.stock?.count, head === "paddle"
          ? {
              operator: "+",
              left: {
                operator: "+",
                left: { operator: "+", left: 0, right: 3 * factor },
                right: 5 * factor,
              },
              right: 3 * factor,
            }
          : { operator: "*", left: 4, right: 8 * factor });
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
    const part = AutoMovieArchetypeHairCare.part(head === "paddle"
      ? { head, bristleField: [1.5, 2.5] }
      : { head, rings: 3.5, ringBristles: 4 });
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.compile(AutoMovieArchetypePart.model("brush", AutoMovieArchetypePart.use(part, { detail: "low" })));
      assert.ok(!result.success);
      const refused = result.errors.filter(({ path }) => path.includes("repeat.count"));
      assert.equal(refused.length, head === "paddle" ? 2 : 1, JSON.stringify(result.errors));
    } finally {
      compiler.close();
    }
  });
}

test("a paddle with one column puts all three bristles on the centre line", () => {
  const declaration = AutoMovieArchetypeHairCare.create({
    kind: "hairbrush", ...AutoMovieArchetypeHairCare.REFERENCE.hairbrush, bristleField: [3], bristleSpacing: 0.012,
  });
  const { model, reader } = prepareArchetype(declaration, { tables: ["extent"] });
  assertNear(model.properties!.mass, 0.12, "paddle mass");
  assert.equal(Object.hasOwn(model.dimensions, "bristleField"), false);
  const pins = model.parts.filter(({ name }) => name?.startsWith("bristle1-"));
  assert.deepEqual([...new Set(pins.map(({ name }) => name))].sort(), ["bristle1-0", "bristle1-1", "bristle1-2"]);
  const ids = pins.map(({ id }) => id);
  const x = archetypeExtent(reader, "x", ids);
  assertNear((x.low + x.high) / 2, 0, "centre of the column");
  assertNear(archetypeExtent(reader, "z", ids).size, 0.026, "two gaps plus a pin diameter");
});

test("a single column or ring stays centred when the brush is drawn", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [part, axis, thickness] of [
      [AutoMovieArchetypeHairCare.part({ head: "paddle", bristleField: [3] }), 0, 0.024],
      [AutoMovieArchetypeHairCare.part({ head: "round", rings: 1, ringBristles: 8 }), 1, 0.01415],
    ] as const) {
      const leaf = part.uses.bristles!.part;
      assert.ok(leaf.type === "leaf");
      const { model } = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypePart.model("pins", AutoMovieArchetypePart.use(leaf, { detail: "high" }))),
      );
      const count = axis === 0 ? 3 : 8;
      assertNear(model.properties!.mass, 925 * count * Math.PI * 0.001 ** 2 * thickness, "pin stock");
      const clear = new Set(model.materials.filter(({ opacity }) => opacity === 0).map(({ id }) => id));
      const visible = model.parts.filter(({ material }) => material === null || !clear.has(material));
      assert.equal(visible.length, 1);
      const { geometry } = visible[0]!;
      assert.ok(geometry.type === "mesh");
      const { positions } = geometry.mesh;
      let low = Infinity;
      let high = -Infinity;
      for (let i: number = axis; i < positions.length; i += 3) {
        low = Math.min(low, positions[i]!);
        high = Math.max(high, positions[i]!);
      }
      assertNear(low, -0.001, "near face");
      assertNear(high, 0.001, "far face");
    }
  } finally {
    compiler.close();
  }
});

test("the paddle brush refuses columns that overrun the cushion, including bound spacings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const detail of ["low", "high"] as const) {
      const brush = AutoMovieArchetypeHairCare.part({ bristleSpacing: { dimension: "pitch" } });
      const compile = (pitch: number) => compiler.model.compile(AutoMovieArchetypePart.model("brush", AutoMovieArchetypePart.use(brush, {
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
  const brush = AutoMovieArchetypeHairCare.part({ head: "round", rings: 65536, ringBristles: 65536 });
  const pins = brush.uses.bristles!.part;
  assert.ok(pins.type === "leaf");
  const compiler = new AutoMovieCompiler();
  try {
    const low = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("pins", AutoMovieArchetypePart.use(pins, { detail: "low" }))));
    assert.ok(low.model.properties);
    assertNear(low.model.properties.mass, 2 ** 32 * 925 * Math.PI * 0.001 ** 2 * 0.01415, "mass of all pins");
    const high = compiler.model.compile(AutoMovieArchetypePart.model("brush", AutoMovieArchetypePart.use(brush, { detail: "high" })));
    assert.ok(!high.success);
    assert.ok(high.errors.some(({ reason }) => reason.includes("Drawing work budget")), JSON.stringify(high.errors));
  } finally {
    compiler.close();
  }
});

test("lays a paddle brush on its back with its bristles up", () => {
  assertObjectPart(AutoMovieArchetypeHairCare.part(), {
    kg: 0.12,
    // Head, half of it as the cushion's rise, and the bristles with their round ends.
    size: [0.0762, 0.018 + 0.009 + 0.014 + 0.001, 0.0986 + 0.13],
    tolerance: 1e-4,
  });
  readObjects({ brush: AutoMovieArchetypeHairCare.part() }, ({ site }) =>
    assertTriple(site("brush", "bristleFace").at, [0, 0.042, 0.0986 + 0.065], "tips"),
  );
});

test("a single ring supports the round brush at the middle of the bristle field", () => {
  const brush = AutoMovieArchetypeHairCare.part({ head: "round", rings: 1, ringBristles: 8 });
  readObjects({ brush }, ({ site, extent }) => {
    const { out } = site("brush", "bristleFace");
    // The near edge of the one ring is 1 mm short of the barrel centre.
    const along = 0.18 - 0.001 - 0.011;
    assertNear(0.011 - along * out[2], 0.0335 * out[1], "centre ring tangent");
    assert.ok(Math.abs(extent("brush").min.y) < 1e-4);
  });
});

test("lays a round brush on its butt and its first ring", () => {
  const brush = AutoMovieArchetypeHairCare.part({ head: "round" });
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
  const dryer = AutoMovieArchetypeHairCare.part({ kind: "hairdryer" });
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
      light: AutoMovieArchetypeHairCare.part({ kind: "hairdryer", motorMass: 0.1 }),
      heavy: AutoMovieArchetypeHairCare.part({ kind: "hairdryer", motorMass: 0.3 }),
    },
    ({ weigh }) => {
      const more: number = weigh("heavy").mass - weigh("light").mass;
      assert.ok(Math.abs(more - 0.2) < 1e-9, `${more} kg more`);
    },
  ));

test.each([0.04, 0.05])("rests the bristles of a %d m round head on the first ring", (headWidth) =>
  readObjects({ brush: AutoMovieArchetypeHairCare.part({ head: "round", headWidth }) }, ({ site }) => {
    const { at, out } = site("brush", "bristleFace");
    const reach = headWidth / 2 + 0.012;
    const sine = -out[2];
    const cosine = out[1];
    assertNear(0.011 + 0.12 * sine, reach * cosine, "first ring tangent");
    assertTriple(at, [
      0, 0.011 + 0.169 * sine + reach * cosine, 0.011 + 0.169 * cosine - reach * sine,
    ], "bristle ends");
  }));

test("the head, handle and bristle radius set the paddle contacts independently", () => {
  for (const bristleRadius of [0.0008, 0.0012]) {
    const paddle = AutoMovieArchetypeHairCare.part({
      handleLength: 0.14, handleThickness: 0.02, headLength: 0.12, headThickness: 0.018,
      bristleLength: 0.015, bristleRadius, build: { dome: 0.2 },
    });
    readObjects({ paddle }, ({ site }) => {
      assertTriple(site("paddle", "grip").at, [0, 0.01, 0.07], "grip");
      assertTriple(site("paddle", "bristleFace").at, [0, 0.0376 + bristleRadius, 0.2], "pin ends");
    });
  }
  assertPartColorChange((head) => AutoMovieArchetypeHairCare.part({ colors: { head } }));
  assertPartColorChange((barrel) => AutoMovieArchetypeHairCare.part({ head: "round", colors: { barrel } }));
});

test("a dryer keeps its nozzle fixed as the setback, grille and switch travel change", () => {
  const build = { kind: "hairdryer", bodyLength: 0.2, handleLength: 0.14, bodyDiameter: 0.1,
    nozzleLength: 0.06, switchTravel: 0.01 } as const;
  const ring = AutoMovieArchetypeHairCare.part({ ...build, handleSetback: 0.06, build: { spokes: 0 } });
  const grille = AutoMovieArchetypeHairCare.part({ ...build, handleSetback: 0.08, build: { spokes: 5 } });
  readObjects({ ring, grille }, ({ site, weigh, compiler }) => {
    for (const [id, setback, count] of [["ring", 0.06, 0], ["grille", 0.08, 5]] as const) {
      const scene = requireArchetypeFixture(compiler.parts.appearance(id));
      assert.equal(scene.parts.filter((p) => p.id.includes("grilleSpoke")).length, count);
      const start = site(id, "powerSwitchPush").at;
      assertNear(start[2], setback + 0.019 + 0.12 * 0.038, "switch on the grip");
      for (const powerSwitch of [0, 0.005, 0.01]) {
        assertTriple(site(id, "nozzle", { powerSwitch }).at, [0, 0.19, 0.26], "fixed nozzle");
        assertNear(site(id, "powerSwitchPush", { powerSwitch }).at[1], 0.105 + powerSwitch, "switch");
      }
    }
    assert.ok(weigh("grille").mass > weigh("ring").mass);
  });
  readPart(grille, (dryer) => dryer.refuses({ powerSwitch: 0.011 }));
  assertPartColorChange((body) => AutoMovieArchetypeHairCare.part({ kind: "hairdryer", colors: { body } }));
});
