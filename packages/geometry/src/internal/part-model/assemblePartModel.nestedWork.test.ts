import type {
  IAutoMovieModelPart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { ISubtreePart } from "../model-compiler/ISubtreePart";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { preparePartRows } from "./preparePartRows";
import { copyChildPartRow } from "./copyChildPartRow";
import { copyChildPartRows } from "./copyChildPartRows";
import { finalizePartLine } from "./finalizePartLine";
import type { IPartLineSpec } from "./IPartLineSpec";
import { preparePartRestById } from "./preparePartRestById";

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
    assert.equal(moreCounts.reads.uses - baseCounts.reads.uses, 14);
    assert.equal(moreCounts.reads.elements - baseCounts.reads.elements, 4);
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
  test("measures line-index build/entries on caller-owned rows and keeps public index fixtures", (): void => {
    let idReads: number = 0;
    let transformReads: number = 0;
    const rows = Array.from({ length: 16 }, (_, i) => ({
      get id(): string { ++idReads; return `part${i}`; },
      get transform() { ++transformReads; return i === 0 ? null : { translation: { x: i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }; },
    })) as unknown as Parameters<typeof preparePartRestById>[0];
    const index = preparePartRestById(rows);
    assert.equal(index.size, 16);
    assert.equal(idReads, 16);
    assert.equal(transformReads, 16);
    assert.equal(index.get("part0")!.translation.x, 0);
    assert.equal(index.get("part5")!.translation.x, 5);

    const lineCounts: ICounted = counted();
    const lineAssembly = assembly("post", {
      post: { part: leaf({ base: port(0, 0, 0), end: port(1, 0, 0) }, lineCounts) },
      car: { part: leaf({ base: port(0, 0, 0), end: port(1, 0, 0) }, lineCounts) },
    }, { base: { use: "post", name: "base" }, top: { use: "car", name: "end" } }, lineCounts, {
      slide: { type: "fixed", from: { use: "post", name: "end" }, to: { use: "car", name: "base" } },
    });
    const withLine = AutoMovieGeometryModel.assemblePart({
      id: "line-positive",
      root: { part: { ...lineAssembly, lines: {
        cord: { from: { at: { use: "post", name: "base" } }, to: { at: { use: "car", name: "end" } }, radius: 0.01, color: "#222222", roughness: 0.7 },
      } } },
    });
    assert.ok(withLine.success, JSON.stringify(withLine.success || withLine.errors));
    assert.equal(withLine.value.model.spans.length, 1);

    const guideCounts: ICounted = counted();
    const guideAssembly = assembly("body", {
      body: { part: leaf({ a: port(0, 0, 0), b: port(1, 0, 0) }, guideCounts) },
    }, { base: { use: "body", name: "a" } }, guideCounts);
    const withGuide = AutoMovieGeometryModel.assemblePart({
      id: "guide-positive",
      root: { part: { ...guideAssembly, guides: [{ a: { use: "body", name: "a" }, b: { use: "body", name: "b" }, gap: 1 }] } },
    });
    assert.ok(withGuide.success, JSON.stringify(withGuide.success || withGuide.errors));
    const badGuide = AutoMovieGeometryModel.assemblePart({
      id: "guide-mismatch",
      root: { part: { ...guideAssembly, guides: [{ a: { use: "body", name: "a" }, b: { use: "body", name: "b" }, gap: 0.5 }] } },
    });
    assert.equal(badGuide.success, false);
    assert.ok(badGuide.errors.some((error) => error.kind === "range" && error.segments.includes("gap")),
      JSON.stringify(badGuide.errors));

    const lookCounts: ICounted = counted();
    const litLeaf = leaf({ base: port(0, 0, 0) }, lookCounts);
    const lit = { ...litLeaf, element: { ...litLeaf.element, emissive: { r: 1, g: 0.9, b: 0.7, a: null, hex: null } } };
    const withLook = AutoMovieGeometryModel.assemblePart({
      id: "look-positive",
      root: { part: {
        ...assembly("lit", { lit: { part: lit } }, { base: { use: "lit", name: "base" } }, lookCounts),
        rig: { channels: [{ id: "power", unit: "1", range: { least: 0, most: 1 }, rest: 0 }] },
        controls: { power: { channel: "power" } },
        outputs: [{
          channel: "power", factor: 1, rest: 0, to: { type: "look", part: "lit", property: "emission" },
        } as unknown as NonNullable<IAutoMoviePartAssembly["outputs"]>[number]],
      } },
    });
    assert.ok(withLook.success, JSON.stringify(withLook.success || withLook.errors));
    const lookPart = withLook.value.scene.parts[0]!;
    assert.ok(lookPart.material !== null);
    assert.equal(withLook.value.scene.outputs?.length, 1);
    const lookOutput = withLook.value.scene.outputs![0]!;
    assert.equal(lookOutput.to.type, "material");
    if (lookOutput.to.type === "material") assert.equal(lookOutput.to.material, lookPart.material);

    const aimCounts: ICounted = counted();
    const aimed = AutoMovieGeometryModel.assemblePart({
      id: "aim-positive",
      root: { part: assembly("post", {
        post: { part: leaf({ base: port(0, 0, 0), pin: port(1, 0, 0) }, aimCounts) },
        copy: { part: leaf({ base: port(0, 0, 0) }, aimCounts), copies: [{ key: "c", frame: {
          type: "facing", xyz: [0, 0, 0], out: { to: { use: "post", name: "pin" } }, along: [0, 0, 1],
        } }] },
      }, { base: { use: "post", name: "base" }, copyBase: { use: "copy", name: "base", key: "c" } }, aimCounts) },
    });
    assert.ok(aimed.success, JSON.stringify(aimed.success || aimed.errors));
    assert.equal(aimed.value.scene.parts.length, 2);
    const aimRotation = aimed.value.ports["copyBase"]!.restFrame.rotation;
    // Rotate local +Y by the quaternion and require it to point along +X (aim direction).
    const aimedY = {
      x: 2 * (aimRotation.x * aimRotation.y - aimRotation.w * aimRotation.z),
      y: 1 - 2 * (aimRotation.x * aimRotation.x + aimRotation.z * aimRotation.z),
      z: 2 * (aimRotation.w * aimRotation.x + aimRotation.y * aimRotation.z),
    };
    assert.ok(Math.abs(aimedY.x - 1) <= 1e-9 && Math.abs(aimedY.y) <= 1e-9 && Math.abs(aimedY.z) <= 1e-9,
      JSON.stringify(aimedY));

    const bandCounts: ICounted = counted();
    const banded = AutoMovieGeometryModel.assemblePart({
      id: "band-positive",
      root: { part: {
        type: "assembly",
        base: "hub",
        uses: {
          hub: { part: leaf({ axle: port(0, 0, 0) }, bandCounts) },
          wheel: { part: leaf({ mount: port(0, 0, 0), tread: port(0, 0, 0) }, bandCounts) },
        },
        joins: { spin: { type: "hinge", from: { use: "hub", name: "axle" }, to: { use: "wheel", name: "mount" }, range: [-360, 360] } },
        bands: { tread: {
          at: { use: "wheel", name: "tread" }, axis: { joint: "spin" }, radius: 0.2,
          interval: [-0.04, 0.04], coaxialGap: 0.001, coaxialAngle: 1, material: "rubber",
        } },
      } },
    });
    assert.ok(banded.success, JSON.stringify(banded.success || banded.errors));
    assert.equal(banded.value.bands["tread"]!.radius, 0.2);
  });
  test("copies one required materialized row through the extracted merge operation", (): void => {
    const transform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const base = {
      id: "old",
      name: "old",
      link: "link",
      frameInLink: transform,
      geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 1, height: 1, depth: 1 } },
      material: null,
      surface: null,
      cell: null,
      solids: [],
      drawnOnly: false,
      occurrence: [] as string[],
      featureIndex: 0,
      sourcePath: [] as (string | number)[],
    };
    let ownKeyCalls: number = 0;
    let propertyReads: number = 0;
    const counted = new Proxy(base, {
      ownKeys(target): (string | symbol)[] {
        ++ownKeyCalls;
        return Reflect.ownKeys(target);
      },
      get(target, key, receiver): unknown {
        if (typeof key === "string") ++propertyReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const copied = copyChildPartRow(
      counted as unknown as Parameters<typeof copyChildPartRow>[0],
      "new",
      "mapped",
      transform,
      "material",
      [],
    );
    // One spread for one required output row; a duplicate spread would read the row twice.
    assert.equal(ownKeyCalls, 1);
    assert.equal(propertyReads, Object.keys(base).length);
    assert.deepEqual([copied.id, copied.link, copied.material], ["new", "mapped", "material"]);
    assert.equal(copied.name, "old");
    assert.deepEqual(copied.sourcePath, []);
  });
  test("measures nested copy traversal across 8/16 leaves and depths with a slow duplicate control", (): void => {
    const identityTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    for (const leaves of [8, 16]) {
      for (const depth of [0, 8, 16]) {
        let ownKeys: number = 0;
        let reads: number = 0;
        const baseRows = Array.from({ length: leaves }, (_, i) => ({
          id: `leaf${i}`, name: `leaf${i}`, link: "l", frameInLink: identityTransform,
          geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 1, height: 1, depth: 1 } },
          material: null, surface: null, cell: null, solids: [], drawnOnly: false,
          occurrence: [] as string[], featureIndex: 0, sourcePath: [] as (string | number)[],
        }));
        const countedRows = baseRows.map((row) => new Proxy(row, {
          ownKeys(target): (string | symbol)[] { ++ownKeys; return Reflect.ownKeys(target); },
          get(target, key, receiver): unknown {
            if (typeof key === "string") ++reads;
            return Reflect.get(target, key, receiver);
          },
        })) as unknown as Parameters<typeof copyChildPartRows>[0];
        const context = (target: Parameters<typeof copyChildPartRows>[1]["target"]) => ({
          label: "inner",
          rootLink: "l",
          usedNames: new Map<string, number>(),
          materialIdMap: undefined,
          targeted: [],
          target,
          mapLink: (link: string): string => link,
          mapFrame: (_link: string, frame: typeof identityTransform) => frame,
          getRootMount: () => (transform: { position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number; w: number } }) => transform,
        });
        let copiedRows: number = 0;
        for (let level = 0; level <= depth; ++level) {
          const target: Parameters<typeof copyChildPartRows>[1]["target"] = [];
          const map = copyChildPartRows(countedRows, context(target) as Parameters<typeof copyChildPartRows>[1]);
          assert.equal(map.size, leaves);
          copiedRows += target.length;
        }
        const derivedUpper: number = leaves * (depth + 1);
        assert.equal(copiedRows, derivedUpper);
        // One spread per required copied row; a second spread would double own-key reads.
        assert.equal(ownKeys, derivedUpper);
        // Equivalent slow path on the same data: two spreads per row exceeds the derived bound.
        let slowOwnKeys: number = 0;
        const slowRows = baseRows.map((row) => new Proxy(row, {
          ownKeys(target): (string | symbol)[] { ++slowOwnKeys; return Reflect.ownKeys(target); },
        }));
        for (let level = 0; level <= depth; ++level)
          for (const row of slowRows) { void { ...row }; void { ...row }; }
        assert.ok(slowOwnKeys > derivedUpper, `slow ownKeys ${slowOwnKeys} vs ${derivedUpper}`);
      }
    }
  });

  test("counts carrier lookups at finalizePartLine for root, moving and empty links", (): void => {
    const frame = {
      translation: { x: 0, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const rootAnchor: IPartLineSpec.IAnchor = { link: "root", portFrame: frame, occurrence: [] };
    const spec = (from: IPartLineSpec.IAnchor, to: IPartLineSpec.IAnchor): IPartLineSpec => ({
      partId: "cord", from, to, radius: 0.01, section: null, length: null, matter: null, path: [],
    });
    const baseRest = new Map([["carrier", {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    }]]);
    let gets: number = 0;
    const countedRest: ReadonlyMap<string, typeof frame> = new Proxy(baseRest, {
      get(target, key, receiver): unknown {
        if (key === "get") return (id: string) => { ++gets; return target.get(id); };
        return Reflect.get(target, key, receiver);
      },
    });
    let sites: number = 0;
    const ensureSite = (): string => { ++sites; return "site"; };
    const linkFrame = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const linkFrames = new Map<string, typeof frame>([["arm", linkFrame], ["empty", linkFrame]]);
    const rootLine = finalizePartLine(spec(rootAnchor, rootAnchor), "root", linkFrames, new Map(), countedRest, ensureSite);
    assert.equal(gets, 0);
    assert.deepEqual([rootLine.from.type, rootLine.to.type], ["part", "part"]);
    assert.deepEqual(rootLine.from, { type: "part", part: null, at: { x: 0, y: 2, z: 0 } });
    const armAnchor: IPartLineSpec.IAnchor = { link: "arm", portFrame: frame, occurrence: [] };
    const movingLine = finalizePartLine(spec(rootAnchor, armAnchor), "root", linkFrames,
      new Map([["arm", ["carrier"]]]), countedRest, ensureSite);
    assert.equal(gets, 1);
    assert.deepEqual(movingLine.to, { type: "part", part: "carrier", at: { x: 0, y: 1, z: 0 } });
    const emptyAnchor: IPartLineSpec.IAnchor = { link: "empty", portFrame: frame, occurrence: [] };
    gets = 0;
    const emptyLine = finalizePartLine(spec(emptyAnchor, rootAnchor), "root", linkFrames,
      new Map([["empty", []]]), countedRest, ensureSite);
    assert.equal(gets, 0);
    assert.equal(sites, 1);
    assert.deepEqual(emptyLine.from, { type: "affordance", affordance: "site" });
  });

});

test("a 0.2 m filling is bounded in the receiver's enclosing draw before its local draw", () => {
  const attempt = (outer: number | undefined, local: number | undefined, prior = false) => {
    const child: IAutoMoviePartUse = {
      part: leaf({ socket: port(0, 0, 0), other: port(3, 0, 0) }, counted()),
      ...(local !== undefined && { values: { width: local } }),
      slot: {
        prior: [{ demand: { mount: "root", ...(prior && { maxSize: { y: 0.1 } }) },
          names: { ports: { root: "other" } } }],
        demand: { mount: "root", maxSize: { x: { dimension: "width" } } },
        names: { ports: { root: "socket" } },
      },
    };
    return AutoMovieGeometryModel.assemblePart({
      id: "receiver",
      root: {
        ...(outer !== undefined && { draw: { family: "receiver", fixed: { width: outer }, units: { width: "m" } } }),
        part: { type: "assembly", base: "box", uses: { box: child }, joins: {},
          ports: { origin: { use: "box", name: "root" } } },
      },
    });
  };
  const path = ["root", "part", "uses", "box", "slot"];
  const small = attempt(0.1, 0.3);
  assert.ok(!small.success);
  assert.deepEqual(small.errors.map(({ kind, segments }) => [kind, segments]),
    [["range", [...path, "demand", "maxSize", "x"]]]);
  for (const result of [attempt(0.3, 0.1), attempt(undefined, 0.3)]) {
    assert.ok(result.success);
    assert.equal(result.value.ports.origin!.restFrame.translation.x, 0);
    assert.equal(result.value.scene.parts.length, 1);
  }
  const both = attempt(0.1, 0.3, true);
  assert.ok(!both.success);
  assert.deepEqual(both.errors.map(({ segments }) => segments), [
    [...path, "prior", 0, "demand", "maxSize", "y"],
    [...path, "demand", "maxSize", "x"],
  ]);
  const missing = attempt(undefined, undefined);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map(({ segments }) => segments), [[...path, "demand", "maxSize", "x"]]);
  const undo = attempt(0.1, 0.3);
  assert.ok(!undo.success);
  assert.deepEqual(undo.errors, small.errors);
});

test("published nested rows retain every translated physical cell at crossed leaf and wrapper counts", () => {
  for (const leaves of [8, 16]) {
    const flat = build(0, leaves - 1, counted());
    assert.ok(flat.success);
    assert.ok(flat.value.scene.parts.some((row) => (row.transform?.translation.x ?? 0) !== 0));
    for (const depth of [8, 16]) {
      const nested = build(depth, leaves - 1, counted());
      assert.ok(nested.success);
      const prefix = "inner:".repeat(depth);
      assert.deepEqual(nested.value.scene.parts.map(({ id }) => id),
        flat.value.scene.parts.map(({ id }) => prefix + id));
      for (const [index, source] of flat.value.scene.parts.entries()) {
        const placed: IAutoMovieModelPart = nested.value.scene.parts[index]!;
        assert.deepEqual(placed.transform, source.transform);
        assert.deepEqual(placed.geometry, source.geometry);
        const cells: readonly IAutoMoviePhysicalShape[] = flat.value.solids[source.id]!;
        assert.equal(cells.length, 1);
        assert.deepEqual(nested.value.solids[placed.id], [{ ...cells[0]!, id: placed.id }]);
      }
      assert.deepEqual(nested.warnings, flat.warnings);
    }
  }
});

test("deferred wrappers match eager maps and solids through occupied names and alternating rotations", () => {
  for (const leaves of [8, 16]) for (const depth of [8, 16]) {
    const flat = build(0, leaves - 1, counted());
    assert.ok(flat.success);
    const compiled = flat.value;
    const source: ISubtreePart[] = compiled.scene.parts.map((part, index) => {
      const solid = compiled.solids[part.id]![0]!;
      return {
        id: part.id, name: part.id, link: "root", frameInLink: part.transform ?? identity(),
        geometry: part.geometry, material: null, surface: null, cell: null,
        solids: index === 0 ? [solid, { ...solid, id: "extra" }] : [solid],
        drawnOnly: false, occurrence: [part.id], featureIndex: 0, sourcePath: ["uses", index],
      };
    });
    let copies = 0;
    const lazy = preparePartRows();
    let child = { rootLink: "root", parts: source.map((row) => new Proxy(row, {
      ownKeys(target) { ++copies; return Reflect.ownKeys(target); },
    })) };
    let eager = source;
    let eagerCopies = 0;
    for (let level = 0; level < depth; ++level) {
      const parent = { rootLink: "root", parts: [] as ISubtreePart[] };
      const mount = { ...identity(), translation: { x: level + 1, y: 2, z: -1 },
        rotation: { x: level % 2 ? 0 : Math.SQRT1_2, y: level % 2 ? Math.SQRT1_2 : 0, z: 0, w: Math.SQRT1_2 } };
      const occupied = "inside:" + eager[0]!.id;
      const names = new Map([[occupied, 1], [occupied + "#1", 1], [occupied + "#2#s", 1]]);
      const before = new Map(names);
      const mapped = lazy.defer(parent, child, "inside", mount, names);
      assert.ok(mapped);
      assert.equal(mapped.get(eager[0]!.id), occupied + "#2");
      const target: ISubtreePart[] = [];
      const rigid = prepareCompose({ position: mount.translation, rotation: mount.rotation });
      const expected = copyChildPartRows(eager.map((row) => new Proxy(row, {
        ownKeys(value) { ++eagerCopies; return Reflect.ownKeys(value); },
      })), {
        label: "inside", rootLink: "root", usedNames: before, materialIdMap: undefined,
        targeted: [], target, mapLink: (id) => id, mapFrame: (_, frame) => compose(mount, frame),
        getRootMount: () => rigid,
      });
      assert.deepEqual([...mapped], [...expected]);
      assert.deepEqual([...names], [...before]);
      child = parent;
      eager = target;
    }
    assert.equal(copies, 0);
    assert.deepEqual(lazy.read(child), eager);
    assert.equal(copies, leaves);
    assert.equal(eagerCopies, leaves * depth);
  }
});

test("a use draw replaces assembly bindings and keeps occurrence overrides independent", () => {
  const draw = { family: "box", fixed: { width: 0.1 }, units: { width: "m" } } as const;
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "body", joins: {}, draw, bindings: { width: { dimension: "span" } },
    uses: { body: { part: leaf({}, counted()) } },
  };
  const make = (change: Omit<IAutoMoviePartUse, "part">, span?: number) =>
    AutoMovieGeometryModel.assemblePart({
      id: "assemblyDraw", root: { part, ...change },
      bindings: { ...(span !== undefined && { span }), other: 0.4 }, units: { span: "m", other: "m" },
    });
  const missing = make({});
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map(({ segments }) => segments), [["root", "part", "bindings", "width"]]);
  for (const [answer, width] of [
    [make({}, 0.2), 0.2],
    [make({ draw: { ...draw, fixed: { width: 0.3 } } }), 0.3],
    [make({ bindings: { width: { dimension: "other" } } }, 0.2), 0.4],
    [make({ values: { width: 0.5 } }, 0.2), 0.5],
    [make({}, 0.2), 0.2],
  ] as const) {
    assert.ok(answer.success);
    assert.equal(answer.value.model.dimensions.width, width);
  }
});

test("a rotated socket carries each public nested fan and solid to its flat location", () => {
  const make = (depth: number, leaves: number) => {
    const counts = counted();
    let fanPart = fan(leaves - 1, counts);
    for (let i = 0; i < depth; ++i) fanPart = wrap(fanPart, counts);
    return AutoMovieGeometryModel.assemblePart({
      id: "turned", root: { part: {
        type: "assembly", base: "stand", uses: {
          stand: { part: leaf({ at: { frame: { xyz: [2, 3, 4], xyzw: [0.5, 0.5, 0.5, 0.5] },
            accepts: "both" } }, counts) },
          carried: { part: fanPart },
        },
        joins: { seat: { type: "fixed", from: { use: "stand", name: "at" }, to: { use: "carried", name: "base" } } },
      } },
    });
  };
  for (const leaves of [8, 16]) {
    const flat = make(0, leaves);
    assert.ok(flat.success);
    const rows = flat.value.scene.parts.filter((part) => part.id.startsWith("carried:"));
    assert.equal(rows.length, leaves);
    assert.deepEqual(rows.map((row) => row.transform!.translation.y).sort((a, b) => a - b),
      Array.from({ length: leaves }, (_, i) => 3 + i / 4));
    for (const depth of [8, 16]) {
      const nested = make(depth, leaves);
      assert.ok(nested.success);
      const carried = nested.value.scene.parts.filter((part) => part.id.startsWith("carried:"));
      assert.equal(carried.length, leaves);
      for (const [i, source] of rows.entries()) {
        const id = source.id.replace("carried:", "carried:" + "inner:".repeat(depth));
        assert.equal(carried[i]!.id, id);
        assert.deepEqual(carried[i]!.transform, source.transform);
        assert.deepEqual(nested.value.solids[id], flat.value.solids[source.id]!.map((solid) => ({ ...solid, id })));
      }
      assert.deepEqual(nested.warnings, flat.warnings);
    }
  }
});
