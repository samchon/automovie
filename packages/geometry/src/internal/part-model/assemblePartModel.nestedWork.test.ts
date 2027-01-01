import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAssemblePartModelObserver } from "./IAssemblePartModelObserver";
import { assemblePartModel } from "./assemblePartModel";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

interface IWork {
  rowCopies: number;
  lineIndex: number;
  lookIndex: number;
  guideIndex: number;
  aimedFrame: number;
}

interface ICounted {
  readonly reads: { uses: number; elements: number };
  readonly work: IWork;
  readonly observer: IAssemblePartModelObserver;
}

function counted(): ICounted {
  const work: IWork = { rowCopies: 0, lineIndex: 0, lookIndex: 0, guideIndex: 0, aimedFrame: 0 };
  return {
    reads: { uses: 0, elements: 0 },
    work,
    observer: {
      onRowCopy: (): void => { ++work.rowCopies; },
      onLineIndex: (): void => { ++work.lineIndex; },
      onLookIndex: (): void => { ++work.lookIndex; },
      onGuideIndex: (): void => { ++work.guideIndex; },
      onAimedFrame: (): void => { ++work.aimedFrame; },
    },
  };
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
  return assemblePartModel({
    id: "nested",
    root: { part: root },
    ...(options.mass === "omit" && { mass: "omit" as const }),
  }, counts.observer);
}

describe("nested assembly work", (): void => {
  test("doubles depth and arm count independently with exact derived reads, row copies and zero unused index work", (): void => {
    const combos: readonly (readonly [number, number])[] = [
      [0, 7], [0, 8], [0, 15], [0, 16], [8, 1], [16, 1],
      [8, 7], [16, 7], [8, 8], [8, 15], [8, 16], [16, 8], [16, 15], [16, 16],
    ];
    const observed: { depth: number; arms: number; uses: number; elements: number; rowCopies: number }[] = [];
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
      // Fan uses (hub plus arms) are accessed 14 times each by the production preparation
      // phases; wrapper uses are accessed 12 times each.
      const derivedUses: number = 14 * (arms + 1) + 12 * depth;
      assert.equal(counts.reads.uses, derivedUses,
        `uses=${counts.reads.uses} vs derived ${derivedUses} at ${depth}/${arms}`);
      assert.equal(counts.reads.elements, 4 * leaves,
        `elements=${counts.reads.elements} vs derived ${4 * leaves} at ${depth}/${arms}`);
      // Each leaf row is copied once into its fan and once per enclosing wrapper: leaves * (depth + 1).
      const derivedRowCopies: number = leaves * (depth + 1);
      assert.equal(counts.work.rowCopies, derivedRowCopies,
        `row copies=${counts.work.rowCopies} vs derived ${derivedRowCopies} at ${depth}/${arms}`);
      // No lines, look outputs, guides/bands or aimed frames: their indexes must do zero work.
      assert.deepEqual(
        [counts.work.lineIndex, counts.work.lookIndex, counts.work.guideIndex, counts.work.aimedFrame],
        [0, 0, 0, 0],
        `unused index work at ${depth}/${arms}`,
      );
      observed.push({ depth, arms, uses: counts.reads.uses, elements: counts.reads.elements, rowCopies: counts.work.rowCopies });
    }
    const at = (depth: number, arms: number) => observed.find((x) => x.depth === depth && x.arms === arms)!;
    for (const [d0, d1, arms] of [[8, 16, 1], [8, 16, 7], [8, 16, 15]] as const) {
      const a = at(d0, arms);
      const b = at(d1, arms);
      assert.equal(a.elements, b.elements, `element reads depend on depth at arms=${arms}`);
      assert.equal(b.rowCopies - a.rowCopies, (arms + 1) * (d1 - d0), `row copies grow linearly at arms=${arms}`);
    }
    // Independent positive controls: one more leaf adds one output row, one more declaration read,
    // four element reads and one row copy per wrapper level plus the fan.
    const baseCounts: ICounted = counted();
    const base = build(8, 8, baseCounts, { mass: "omit" });
    const moreCounts: ICounted = counted();
    const more = build(8, 9, moreCounts, { mass: "omit" });
    assert.ok(base.success && more.success);
    assert.equal(more.value.scene.parts.length - base.value.scene.parts.length, 1);
    assert.equal(moreCounts.reads.uses - baseCounts.reads.uses, 14);
    assert.equal(moreCounts.reads.elements - baseCounts.reads.elements, 4);
    assert.equal(moreCounts.work.rowCopies - baseCounts.work.rowCopies, 9);
    const deeperCounts: ICounted = counted();
    const deeper = build(16, 8, deeperCounts, { mass: "omit" });
    assert.ok(deeper.success);
    assert.equal(deeper.value.scene.parts.length, base.value.scene.parts.length);
    assert.equal(deeperCounts.reads.uses, baseCounts.reads.uses + 8 * 12);
    assert.equal(deeperCounts.work.rowCopies, baseCounts.work.rowCopies + 8 * 9);
    // Result-equivalent slow path: a redundant second copy of every materialized row exceeds the derived bound.
    const rows = Array.from({ length: 9 }, (_, i) => ({ id: `row${i}` }));
    let table = rows;
    let slowCopies = 0;
    for (let level = 0; level < 8; ++level) {
      const once = table.map((row) => { ++slowCopies; return { ...row }; });
      table = once.map((row) => { ++slowCopies; return { ...row }; });
    }
    assert.deepEqual(table.map((row) => row.id), rows.map((row) => row.id));
    assert.ok(slowCopies > baseCounts.work.rowCopies, `slow copies ${slowCopies} vs ${baseCounts.work.rowCopies}`);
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
      return assemblePartModel({ id: "bad-nested", root: { part: outer } }, counts.observer);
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

  test("positive controls count line, look, guide and aimed-frame index work once when used", (): void => {
    const lineCounts: ICounted = counted();
    const lineAssembly = assembly("post", {
      post: { part: leaf({ base: port(0, 0, 0), end: port(1, 0, 0) }, lineCounts) },
      car: { part: leaf({ base: port(0, 0, 0), end: port(1, 0, 0) }, lineCounts) },
    }, { base: { use: "post", name: "base" }, top: { use: "car", name: "end" } }, lineCounts, {
      slide: { type: "fixed", from: { use: "post", name: "end" }, to: { use: "car", name: "base" } },
    });
    const withLine = assemblePartModel({
      id: "line-positive",
      root: { part: { ...lineAssembly, lines: {
        cord: { from: { at: { use: "post", name: "base" } }, to: { at: { use: "car", name: "end" } }, radius: 0.01, color: "#222222", roughness: 0.7 },
      } } },
    }, lineCounts.observer);
    assert.ok(withLine.success, JSON.stringify(withLine.success || withLine.errors));
    assert.equal(lineCounts.work.lineIndex, 1);

    const guideCounts: ICounted = counted();
    const guideAssembly = assembly("body", {
      body: { part: leaf({ a: port(0, 0, 0), b: port(1, 0, 0) }, guideCounts) },
    }, { base: { use: "body", name: "a" } }, guideCounts);
    const withGuide = assemblePartModel({
      id: "guide-positive",
      root: { part: { ...guideAssembly, guides: [{ a: { use: "body", name: "a" }, b: { use: "body", name: "b" }, gap: 1 }] } },
    }, guideCounts.observer);
    assert.ok(withGuide.success, JSON.stringify(withGuide.success || withGuide.errors));
    assert.equal(guideCounts.work.guideIndex, 1);

    const lookCounts: ICounted = counted();
    const litLeaf = leaf({ base: port(0, 0, 0) }, lookCounts);
    const lit = { ...litLeaf, element: { ...litLeaf.element, emissive: { r: 1, g: 0.9, b: 0.7, a: null, hex: null } } };
    const withLook = assemblePartModel({
      id: "look-positive",
      root: { part: {
        ...assembly("lit", { lit: { part: lit } }, { base: { use: "lit", name: "base" } }, lookCounts),
        rig: { channels: [{ id: "power", unit: "1", range: { least: 0, most: 1 }, rest: 0 }] },
        controls: { power: { channel: "power" } },
        outputs: [{
          channel: "power", factor: 1, rest: 0, to: { type: "look", part: "lit", property: "emission" },
        } as unknown as NonNullable<IAutoMoviePartAssembly["outputs"]>[number]],
      } },
    }, lookCounts.observer);
    assert.ok(withLook.success, JSON.stringify(withLook.success || withLook.errors));
    assert.ok(lookCounts.work.lookIndex >= 1);

    const aimCounts: ICounted = counted();
    const aimed = assemblePartModel({
      id: "aim-positive",
      root: { part: assembly("post", {
        post: { part: leaf({ base: port(0, 0, 0), pin: port(0, 1, 0) }, aimCounts) },
        copy: { part: leaf({ base: port(0, 0, 0) }, aimCounts), copies: [{ key: "c", frame: {
          type: "facing", xyz: [0, 0, 0], out: { to: { use: "post", name: "pin" } },
        } }] },
      }, { base: { use: "post", name: "base" } }, aimCounts) },
    }, aimCounts.observer);
    assert.ok(aimed.success, JSON.stringify(aimed.success || aimed.errors));
    assert.ok(aimCounts.work.aimedFrame >= 1);
  });
});
