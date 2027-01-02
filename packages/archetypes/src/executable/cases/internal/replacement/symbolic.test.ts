import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { nameInput } from "../../../../internal/test/part-changes/nameInput";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";

type Size = IAutoMovieModelDeclaration.IBind<number, string>;

function near(actual: number, expected: number, what: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 8 * Number.EPSILON * Math.max(1, Math.abs(expected)),
    `${what}: ${actual} != ${expected}`,
  );
}

for (const [name, unit, value, make] of [
  ["ashtray diameter", "m", 0.1, (diameter: Size) => AutoMovieArchetypeAshtray.part({ diameter, kg: 0.258 })],
  ["door width", "m", 0.9, (width: Size) => AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "left", hardware: "knob", width, mass: 20 })],
  ["wet floor sign width", "m", 0.3, (width: Size) =>
    AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width, mass: 2.5 })],
] as const)
  test(`gives a number and a named dimension one product for the ${name}`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const literal = readPartProducts(compiler, make(value));
      const named = readPartProducts(compiler, nameInput(make, unit, value));
      assert.deepEqual([literal.errors, named.errors], [[], []]);
      const { dimensions: _draw, ...products } = comparePartProducts(literal, named);
      for (const [field, changes] of Object.entries(products))
        assert.deepEqual(changes, [], `${name}: ${field}`);
      const expectedMass = name === "ashtray diameter" ? 0.258 : name === "door width" ? 20 : 2.5;
      near(literal.weight?.mass ?? 0, expectedMass, `${name} literal mass`);
      near(named.weight?.mass ?? 0, expectedMass, `${name} named mass`);
      const expectedWidth = name === "ashtray diameter" ? 0.1 : name === "door width" ? value + 0.1 : value;
      near(literal.bounds?.size.x ?? 0, expectedWidth, `${name} literal width`);
      near(named.bounds?.size.x ?? 0, expectedWidth, `${name} named width`);
    } finally {
      compiler.close();
    }
  });

test("increasing the ashtray diameter changes bounds while an explicit mass stays independent", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const base = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ diameter: 0.1, kg: 0.258 }));
    const larger = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ diameter: 0.12, kg: 0.258 }));
    assert.deepEqual([base.errors, larger.errors], [[], []]);
    near(base.bounds?.size.x ?? 0, 0.1, "base width");
    near(larger.bounds?.size.x ?? 0, 0.12, "larger width");
    near(larger.bounds?.size.z ?? 0, 0.12, "larger depth");
    near(base.weight?.mass ?? 0, 0.258, "base mass");
    near(larger.weight?.mass ?? 0, 0.258, "larger mass");
    assert.deepEqual(larger.controls, base.controls);
    assert.notDeepEqual(larger.solids, base.solids);
  } finally {
    compiler.close();
  }
});

test("door and floor hazard changed-input controls change the predicted bounds and preserve explicit mass", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const door = readPartProducts(compiler, AutoMovieArchetypeDoor.part({
      kind: "hinged", hinge: "left", hardware: "knob", width: 0.9, mass: 20,
    }));
    const wider = readPartProducts(compiler, AutoMovieArchetypeDoor.part({
      kind: "hinged", hinge: "left", hardware: "knob", width: 1.0, mass: 20,
    }));
    assert.deepEqual([door.errors, wider.errors], [[], []]);
    near(door.bounds?.size.x ?? 0, 1.0, "door width");
    near(wider.bounds?.size.x ?? 0, 1.1, "wider door width");
    near(door.weight?.mass ?? 0, 20, "door mass");
    near(wider.weight?.mass ?? 0, 20, "wider door mass");
    assert.notDeepEqual(wider.solids, door.solids);

    const sign = readPartProducts(compiler, AutoMovieArchetypeFloorHazardPatch.part({
      kind: "wetFloorSign", width: 0.3, mass: 2.5,
    }));
    const widerSign = readPartProducts(compiler, AutoMovieArchetypeFloorHazardPatch.part({
      kind: "wetFloorSign", width: 0.4, mass: 2.5,
    }));
    assert.deepEqual([sign.errors, widerSign.errors], [[], []]);
    near(sign.bounds?.size.x ?? 0, 0.3, "sign width");
    near(widerSign.bounds?.size.x ?? 0, 0.4, "wider sign width");
    near(sign.weight?.mass ?? 0, 2.5, "sign mass");
    near(widerSign.weight?.mass ?? 0, 2.5, "wider sign mass");
    assert.notDeepEqual(widerSign.solids, sign.solids);
  } finally {
    compiler.close();
  }
});

test("faulty named dimensions report ordered findings and keep the valid partial product", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    for (const [name, make, value] of [
      ["door", (width: Size) => AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "left", hardware: "knob", width, mass: 20 }), -0.9],
      ["floor-hazard", (width: Size) => AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width, mass: 2.5 }), -0.3],
    ] as const) {
      const literal = readPartProducts(compiler, make(value));
      const named = readPartProducts(compiler, nameInput(make, "m", value));
      assert.ok(literal.errors.length > 0, `${name} literal fault`);
      assert.ok(named.errors.length > 0, `${name} named fault`);
      // The literal fails at its fixed draw value; the named binding fails where the symbolic
      // expression reaches the shape and surfaces. Each keeps its own ordered findings.
      assert.ok(literal.errors.some(({ kind, path, value: reported }) =>
        kind === "range" && path.toLowerCase().includes("width") && reported === value),
      JSON.stringify({ name, errors: literal.errors }));
      const expectedNamedPaths = name === "door"
        ? [
            "$.root.part.uses.head.part.element.shape.width",
            "$.root.part.uses.leaf.part.uses.leaf.part.element.shape.width",
            "$.root.uses.frame.sites.aperture.surface",
            "$.root.uses.leaf.uses.mount.sites.knockPanel.surface",
          ]
        : [
            "$.root.part.uses.back.part.uses.panel.part.element.shape.width",
            "$.root.part.uses.cap.part.element.shape.width",
            "$.root.part.uses.front.part.uses.panel.part.element.shape.width",
          ];
      assert.deepEqual(named.errors.map(({ path }) => path), expectedNamedPaths, `${name} named finding order`);
      assert.ok(named.errors.every(({ kind }) => kind === "range"), JSON.stringify({ name, errors: named.errors }));
      // The remaining partial products stay readable rather than becoming a fabricated success.
      assert.ok(named.solids !== null || named.bounds !== null, `${name} partial product`);
      assert.ok(literal.solids !== null || literal.bounds !== null, `${name} literal partial product`);
    }
  } finally {
    compiler.close();
  }
});

test("Banknote literal and named 0.156 m dimensions keep the same mass and physical products", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const make = (length: Size) => AutoMovieArchetypeBanknote.part({ length, kg: 0.001 });
    const literal = readPartProducts(compiler, make(0.156));
    const named = readPartProducts(compiler, nameInput(make, "m", 0.156));
    assert.deepEqual([literal.errors, named.errors], [[], []]);
    near(literal.bounds?.size.x ?? 0, 0.156, "literal length");
    near(named.bounds?.size.x ?? 0, 0.156, "named length");
    const { dimensions: _draw, ...products } = comparePartProducts(literal, named);
    for (const [field, changes] of Object.entries(products))
      assert.deepEqual(changes, [], `banknote: ${field}`);
    assert.equal(named.weight?.mass, literal.weight?.mass);
    assert.deepEqual(named.masses, literal.masses);
  } finally {
    compiler.close();
  }
});
