import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

interface ICounted {
  readonly reads: { uses: number; elements: number };
}

function counted(): ICounted {
  return { reads: { uses: 0, elements: 0 } };
}

function leaf(
  ports: IAutoMoviePartLeaf["ports"],
  counts: ICounted,
  color: string = "#808080",
  shape: IAutoMoviePartLeaf["element"]["shape"] = { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
): IAutoMoviePartLeaf {
  const base = {
    type: "leaf" as const,
    element: {
      shape,
      weight: { type: "measured" as const, kg: 1 },
      color,
      roughness: 0.5,
    },
    ports,
  };
  return {
    ...base,
    get element() {
      ++counts.reads.elements;
      return base.element;
    },
  };
}

function assembly(
  base: string,
  uses: Record<string, IAutoMoviePartUse>,
  ports: IAutoMoviePartAssembly["ports"],
  counts: ICounted,
  joins: IAutoMoviePartAssembly["joins"] = {},
): IAutoMoviePartAssembly {
  const countedUses: Record<string, IAutoMoviePartUse> = {};
  for (const [name, use] of Object.entries(uses)) {
    countedUses[name] = {
      get part() {
        ++counts.reads.uses;
        return use.part;
      },
      ...(use.detail !== undefined && { detail: use.detail }),
      ...(use.seed !== undefined && { seed: use.seed }),
      ...(use.copies !== undefined && { copies: use.copies }),
    };
  }
  return { type: "assembly", base, uses: countedUses, joins, ports };
}

/** A wrapper that adds hierarchy depth without adding a leaf. */
function wrap(inner: IAutoMoviePartAssembly | IAutoMoviePartLeaf, counts: ICounted): IAutoMoviePartAssembly {
  return assembly("inner", { inner: { part: inner } }, {
    base: { use: "inner", name: "base" },
    top: { use: "inner", name: "top" },
  }, counts);
}

/** A hub with a fan of `arms` leaves plus the hub leaf, independent of hierarchy depth. */
function fan(
  arms: number,
  counts: ICounted,
  armColor: (index: number) => string = () => "#808080",
): IAutoMoviePartAssembly {
  const ports: Record<string, IAutoMoviePartPort> = { base: port(0, 0, 0), top: port(0, 0.2, 0) };
  const uses: Record<string, IAutoMoviePartUse> = {
    hub: { part: leaf({ base: port(0, 0, 0), top: port(0, 0.2, 0) }, counts) },
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  for (let i = 0; i < arms; ++i) {
    const name = `arm${String(i).padStart(2, "0")}`;
    ports[name] = port((i + 1) * 0.25, 0, 0);
    uses[name] = { part: leaf({ base: port(0, 0, 0), top: port(0, 0.2, 0) }, counts, armColor(i)) };
    joins[name] = {
      type: "fixed",
      from: { use: "hub", name: `p${i}` },
      to: { use: name, name: "base" },
    };
  }
  // The hub must expose every attachment port.
  const hubLeaf = leaf({
    base: port(0, 0, 0),
    top: port(0, 0.2, 0),
    ...Object.fromEntries(Array.from({ length: arms }, (_, i) => [`p${i}`, port((i + 1) * 0.25, 0, 0)])),
  }, counts);
  uses.hub = { part: hubLeaf };
  return assembly("hub", uses, {
    base: { use: "hub", name: "base" },
    top: { use: "hub", name: "top" },
    ...Object.fromEntries(Array.from({ length: arms }, (_, i) => [`p${i}`, { use: "hub", name: `p${i}` }])),
  }, counts, joins);
}

function build(
  depth: number,
  arms: number,
  counts: ICounted,
  options: { readonly armColor?: (index: number) => string; readonly mass?: "omit" } = {},
) {
  let root: IAutoMoviePartAssembly | IAutoMoviePartLeaf = fan(arms, counts, options.armColor);
  for (let level = 0; level < depth; ++level) root = wrap(root, counts);
  return AutoMovieGeometryModel.assemblePart({
    id: "nested",
    root: { part: root },
    ...(options.mass === "omit" && { mass: "omit" as const }),
  });
}

describe("nested assembly work", (): void => {
  test("crosses depth and arm counts with linear declaration bounds and equivalent outputs", (): void => {
    const combos: readonly (readonly [number, number])[] = [
      [0, 7], [0, 8], [0, 15], [0, 16], [8, 1], [16, 1],
      [8, 7], [16, 7], [8, 8], [8, 15], [8, 16], [16, 8], [16, 15], [16, 16],
    ];
    const observed: { depth: number; arms: number; uses: number; elements: number }[] = [];
    for (const [depth, arms] of combos) {
      const counts: ICounted = counted();
      const made = build(depth, arms, counts, { mass: "omit" });
      assert.ok(made.success, JSON.stringify(made.success || made.errors));
      const { scene, deferredMass, solids } = made.value;
      const leaves: number = arms + 1;
      // The hub is one additional leaf; wrappers add no leaf.
      assert.equal(scene.parts.length, leaves, `depth=${depth} arms=${arms}`);
      assert.ok(deferredMass !== undefined);
      assert.equal(deferredMass.length, leaves, `depth=${depth} arms=${arms}`);
      assert.equal(Object.keys(solids).length, leaves, `depth=${depth} arms=${arms}`);
      assert.equal(Object.keys(made.value.masses).length, 0);
      // Derived upper bounds from the declaration phases: fan uses are read at most 14
      // times each and wrapper uses at most 12; each leaf element at most 4 times.
      const derivedUses: number = 14 * (arms + 1) + 12 * depth;
      assert.ok(counts.reads.uses <= derivedUses,
        `uses=${counts.reads.uses} over derived ${derivedUses} at ${depth}/${arms}`);
      assert.ok(counts.reads.elements <= 4 * leaves,
        `elements=${counts.reads.elements} over derived ${4 * leaves} at ${depth}/${arms}`);
      observed.push({ depth, arms, uses: counts.reads.uses, elements: counts.reads.elements });
    }
    const at = (depth: number, arms: number) => observed.find((x) => x.depth === depth && x.arms === arms)!;
    for (const [d0, d1, arms] of [[8, 16, 1], [8, 16, 7], [8, 16, 15]] as const) {
      const a = at(d0, arms);
      const b = at(d1, arms);
      assert.equal(a.elements, b.elements, `element reads depend on depth at arms=${arms}`);
      assert.ok(b.uses <= a.uses + 12 * (d1 - d0), `wrapper reads jump at arms=${arms}`);
    }
    // Equivalent outputs across depths: wrappers add no geometry, mass or property difference.
    for (const arms of [7, 15]) {
      const shallow = build(8, arms, counted());
      const deep = build(16, arms, counted());
      assert.ok(shallow.success && deep.success);
      assert.deepEqual(
        shallow.value.scene.parts.map((part) => part.geometry),
        deep.value.scene.parts.map((part) => part.geometry),
      );
      assert.deepEqual(Object.values(shallow.value.model.masses), Object.values(deep.value.model.masses));
      assert.deepEqual(shallow.value.model.properties, deep.value.model.properties);
    }
    // Independent positive control: one more leaf adds one output row and declaration reads.
    const baseCounts: ICounted = counted();
    const base = build(8, 8, baseCounts, { mass: "omit" });
    const moreCounts: ICounted = counted();
    const more = build(8, 9, moreCounts, { mass: "omit" });
    assert.ok(base.success && more.success);
    assert.equal(more.value.scene.parts.length - base.value.scene.parts.length, 1);
    assert.ok(moreCounts.reads.uses > baseCounts.reads.uses);
    assert.ok(moreCounts.reads.elements > baseCounts.reads.elements);
  });

  test("normal mode keeps model parts, masses and properties separately from omitted mass", (): void => {
    for (const [depth, arms] of [[0, 7], [8, 15], [16, 7]] as const) {
      const firstCounts: ICounted = counted();
      const secondCounts: ICounted = counted();
      const first = build(depth, arms, firstCounts);
      const second = build(depth, arms, secondCounts);
      assert.ok(first.success && second.success);
      const leaves: number = arms + 1;
      assert.equal(first.value.scene.parts.length, leaves);
      assert.equal(first.value.model.parts.length, leaves);
      assert.equal(Object.keys(first.value.model.masses).length, leaves);
      assert.equal(Object.keys(first.value.solids).length, leaves);
      assert.deepEqual(first.value.model.properties, second.value.model.properties);
      assert.deepEqual(first.value.model.masses, second.value.model.masses);
    }
  });

  test("keeps geometry, mass and ordered validation after a colour-only edit and restores on undo", (): void => {
    const baseCounts: ICounted = counted();
    const editedCounts: ICounted = counted();
    const undoCounts: ICounted = counted();
    const base = build(8, 8, baseCounts);
    const edited = build(8, 8, editedCounts, { armColor: (i) => (i === 3 ? "#cc2222" : "#808080") });
    const undone = build(8, 8, undoCounts);
    assert.ok(base.success && edited.success && undone.success);
    const signature = (made: typeof base) => made.success
      ? made.value.scene.parts.map((part) => [part.id, part.geometry, part.material])
      : null;
    assert.deepEqual(edited.value.scene.parts.map((p) => [p.id, p.geometry]),
      base.value.scene.parts.map((p) => [p.id, p.geometry]));
    const editedMaterial = edited.value.scene.materials.find((m) =>
      m.id === edited.value.scene.parts[3]!.material);
    const baseMaterial = base.value.scene.materials.find((m) =>
      m.id === base.value.scene.parts[3]!.material);
    assert.ok(editedMaterial !== undefined && baseMaterial !== undefined);
    assert.notDeepEqual(editedMaterial.baseColor, baseMaterial.baseColor);
    assert.equal(editedMaterial.baseColor.hex, "#cc2222");
    assert.equal(baseMaterial.baseColor.hex, "#808080");
    assert.deepEqual(edited.value.scene.parts.map((p) => p.id), base.value.scene.parts.map((p) => p.id));
    const errorsOf = (made: typeof base): readonly unknown[] =>
      "errors" in made ? (made.errors as readonly unknown[]) : [];
    assert.deepEqual(edited.value.model.masses, base.value.model.masses);
    assert.deepEqual(errorsOf(edited), errorsOf(base));
    // Undo restores the original colour, material and all geometry/mass/validation.
    assert.deepEqual(signature(undone), signature(base));
    const undoneMaterial = undone.value.scene.materials.find((m) =>
      m.id === undone.value.scene.parts[3]!.material);
    assert.ok(undoneMaterial !== undefined);
    assert.equal(undoneMaterial.baseColor.hex, "#808080");
    assert.deepEqual(undoneMaterial.baseColor, baseMaterial.baseColor);
    assert.deepEqual(undone.value.model.masses, base.value.model.masses);
    assert.deepEqual(errorsOf(undone), errorsOf(base));
  });

  test("reports nested sibling faults in child-label order through edit and undo with exact authored paths", (): void => {
    const counts: ICounted = counted();
    const broken = (property: "width" | "height"): IAutoMoviePartLeaf => leaf(
      { base: port(0, 0, 0), top: port(0, 0.2, 0) },
      counts,
      "#808080",
      property === "width"
        ? { type: "box", width: -1, height: 0.2, depth: 0.2 }
        : { type: "box", width: 0.2, height: -1, depth: 0.2 },
    );
    const valid = (): IAutoMoviePartLeaf => leaf({ base: port(0, 0, 0), top: port(0, 0.2, 0) }, counts);
    const make = (zFault: boolean, aFault: boolean) => {
      const inner = assembly("aBad", {
        zBad: { part: zFault ? broken("width") : valid() },
        aBad: { part: aFault ? broken("height") : valid() },
      }, {
        base: { use: "aBad", name: "base" },
        top: { use: "aBad", name: "top" },
      }, counts, {
        zBad: { type: "fixed", from: { use: "aBad", name: "top" }, to: { use: "zBad", name: "base" } },
      });
      const outer = wrap(inner, counts);
      return AutoMovieGeometryModel.assemblePart({ id: "bad-nested", root: { part: outer } });
    };
    const both = make(true, true);
    assert.equal(both.success, false);
    assert.equal(both.errors.length, 2, JSON.stringify(both.errors));
    assert.deepEqual(both.errors.map((error) => error.segments), [["width"], ["height"]]);
    assert.deepEqual(both.errors.map((error) => error.via?.[0]?.segments), [
      ["root", "uses", "inner", "uses", "zBad", "element", "shape"],
      ["root", "uses", "inner", "uses", "aBad", "element", "shape"],
    ]);
    assert.ok(both.errors[0]!.reason.includes("width"), both.errors[0]!.reason);
    assert.ok(both.errors[1]!.reason.includes("height"), both.errors[1]!.reason);
    // Edit one sibling at a time; competing faults are reported in child-label order, then recover.
    const onlyZ = make(true, false);
    assert.equal(onlyZ.success, false);
    assert.deepEqual(onlyZ.errors.map((error) => error.segments), [["width"]]);
    assert.deepEqual(onlyZ.errors[0]!.via?.[0]?.segments,
      ["root", "uses", "inner", "uses", "zBad", "element", "shape"]);
    const onlyA = make(false, true);
    assert.equal(onlyA.success, false);
    assert.deepEqual(onlyA.errors.map((error) => error.segments), [["height"]]);
    assert.deepEqual(onlyA.errors[0]!.via?.[0]?.segments,
      ["root", "uses", "inner", "uses", "aBad", "element", "shape"]);
    const clean = make(false, false);
    assert.ok(clean.success, JSON.stringify(clean.success || clean.errors));
    // Undo returns to the two-fault state.
    const undo = make(true, true);
    assert.equal(undo.success, false);
    assert.deepEqual(undo.errors.map((error) => error.segments), [["width"], ["height"]]);
  });
  test("reads line declarations only for zero, one and multiple lines at both leaf sizes", (): void => {
    for (const arms of [7, 15]) {
      let lineReads: number = 0;
      const line = () => ({
        get from() { ++lineReads; return { at: { use: "hub", name: "base" } }; },
        get to() { ++lineReads; return { at: { use: "hub", name: "top" } }; },
        get radius() { ++lineReads; return 0.01; },
        get color() { ++lineReads; return "#222222"; },
        get roughness() { ++lineReads; return 0.7; },
      });
      const buildWith = (lineCount: number) => {
        const counts: ICounted = counted();
        const root = fan(arms, counts);
        const lines = lineCount === 0
          ? undefined
          : Object.fromEntries(Array.from({ length: lineCount }, (_, i) => [`cord${i}`, line()]));
        return AutoMovieGeometryModel.assemblePart({
          id: `lines-${arms}-${lineCount}`,
          root: { part: { ...root, ...(lines !== undefined && { lines }) } },
        });
      };
      lineReads = 0;
      const zero = buildWith(0);
      assert.ok(zero.success, JSON.stringify(zero.success || zero.errors));
      assert.equal(lineReads, 0, `zero lines at arms=${arms}`);
      lineReads = 0;
      const one = buildWith(1);
      assert.ok(one.success, JSON.stringify(one.success || one.errors));
      const oneReads: number = lineReads;
      assert.ok(oneReads > 0, `one line reads at arms=${arms}`);
      lineReads = 0;
      const two = buildWith(2);
      assert.ok(two.success, JSON.stringify(two.success || two.errors));
      assert.ok(lineReads > oneReads, `two lines reads ${lineReads} vs one ${oneReads} at arms=${arms}`);
    }
  });

});
