import type {
  IAutoMovieCompilerLocation,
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
  locations: Readonly<Record<string, IAutoMovieCompilerLocation>> = {},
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
      ...(locations[name] !== undefined && { location: locations[name] }),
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
  test("doubles depth and arm count independently, counting the hub as a leaf and deriving linear declaration work", (): void => {
    const combos: readonly (readonly [number, number])[] = [
      [0, 8], [0, 16], [8, 1], [16, 1],
      [8, 8], [8, 16], [16, 8], [16, 16],
    ];
    const observed: { depth: number; arms: number; uses: number; elements: number; bytes: number }[] = [];
    for (const [depth, arms] of combos) {
      const counts: ICounted = { reads: { uses: 0, elements: 0 } };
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
      // Fan uses (hub plus arms) are accessed 14 times each by the production preparation
      // phases; wrapper uses are accessed 12 times each. A per-level copy or rescan would exceed this.
      const derivedUses: number = 14 * (arms + 1) + 12 * depth;
      assert.equal(counts.reads.uses, derivedUses,
        `uses=${counts.reads.uses} vs derived ${derivedUses} at ${depth}/${arms}`);
      assert.equal(counts.reads.elements, 4 * leaves,
        `elements=${counts.reads.elements} vs derived ${4 * leaves} at ${depth}/${arms}`);
      // Retained output bytes are linear in leaves and independent of wrapper depth.
      const bytes: number = JSON.stringify(scene.parts).length + JSON.stringify(solids).length;
      observed.push({ depth, arms, uses: counts.reads.uses, elements: counts.reads.elements, bytes });
    }
    // Crossed combinations and independent doubling: same leaves at two depths retain equal bytes,
    // and doubling leaves at fixed depth stays within twice the bytes plus fixed overhead.
    const at = (depth: number, arms: number) => observed.find((x) => x.depth === depth && x.arms === arms)!;
    for (const [d0, d1, arms] of [[8, 16, 8], [8, 16, 16], [8, 16, 1], [0, 0, 8]] as const) {
      const a = at(d0, arms);
      const b = at(d1, arms);
      // Retained bytes grow linearly with wrapper prefixes, never with depth times leaves.
      assert.ok(b.bytes >= a.bytes, `bytes shrink at arms=${arms}`);
      assert.ok(b.bytes - a.bytes <= 40 * (d1 - d0) * (arms + 1), `bytes jump ${a.bytes} -> ${b.bytes}`);
      assert.equal(a.elements, b.elements, `element reads depend on depth at arms=${arms}`);
    }
    assert.ok(at(0, 16).bytes <= 2 * at(0, 8).bytes + 1024);
    // Independent positive control: adding a leaf adds one use declaration read and one output row.
    const baseCounts: ICounted = { reads: { uses: 0, elements: 0 } };
    const base = build(8, 8, baseCounts, { mass: "omit" });
    const moreCounts: ICounted = { reads: { uses: 0, elements: 0 } };
    const more = build(8, 9, moreCounts, { mass: "omit" });
    assert.ok(base.success && more.success);
    assert.equal(more.value.scene.parts.length - base.value.scene.parts.length, 1);
    assert.ok(moreCounts.reads.uses > baseCounts.reads.uses);
    assert.ok(moreCounts.reads.elements > baseCounts.reads.elements);
    // A deeper wrapper costs one declaration read and no extra leaf row.
    const deeperCounts: ICounted = { reads: { uses: 0, elements: 0 } };
    const deeper = build(16, 8, deeperCounts, { mass: "omit" });
    assert.ok(deeper.success);
    assert.equal(deeper.value.scene.parts.length, base.value.scene.parts.length);
    assert.equal(deeperCounts.reads.uses, baseCounts.reads.uses + 8 * 12);
  });

  test("keeps geometry, mass and ordered validation after a colour-only edit and restores on undo", (): void => {
    const baseCounts: ICounted = { reads: { uses: 0, elements: 0 } };
    const editedCounts: ICounted = { reads: { uses: 0, elements: 0 } };
    const undoCounts: ICounted = { reads: { uses: 0, elements: 0 } };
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
    // Undo restores the original material and all geometry/mass/validation.
    assert.deepEqual(signature(undone), signature(base));
    assert.deepEqual(undone.value.model.masses, base.value.model.masses);
    assert.deepEqual(errorsOf(undone), errorsOf(base));
  });

  test("reports nested sibling faults in child-label order with exact segments and source locations", (): void => {
    const counts: ICounted = { reads: { uses: 0, elements: 0 } };
    const broken = (property: "width" | "height"): IAutoMoviePartLeaf => leaf(
      { base: port(0, 0, 0), top: port(0, 0.2, 0) },
      counts,
      "#808080",
      property === "width"
        ? { type: "box", width: -1, height: 0.2, depth: 0.2 }
        : { type: "box", width: 0.2, height: -1, depth: 0.2 },
    );
    const inner = assembly("aBad", {
      zBad: { part: broken("width") },
      aBad: { part: broken("height") },
    }, {
      base: { use: "aBad", name: "base" },
      top: { use: "aBad", name: "top" },
    }, counts, {
      zBad: { type: "fixed", from: { use: "aBad", name: "top" }, to: { use: "zBad", name: "base" } },
    }, {
      zBad: { file: "nested.ts", line: 20, column: 3 },
      aBad: { file: "nested.ts", line: 10, column: 3 },
    });
    const outer = wrap(inner, counts);
    const made = AutoMovieGeometryModel.assemblePart({ id: "bad-nested", root: { part: outer } });
    assert.equal(made.success, false);
    assert.equal(made.errors.length, 2, JSON.stringify(made.errors));
    assert.deepEqual(made.errors.map((error) => error.segments), [["width"], ["height"]]);
    // Exact authored source paths identify each independently faulty sibling.
    assert.deepEqual(made.errors.map((error) => error.via?.[0]?.segments), [
      ["root", "uses", "inner", "uses", "zBad", "element", "shape"],
      ["root", "uses", "inner", "uses", "aBad", "element", "shape"],
    ]);
    assert.ok(made.errors[0]!.reason.includes("width"), made.errors[0]!.reason);
    assert.ok(made.errors[1]!.reason.includes("height"), made.errors[1]!.reason);
  });
});
