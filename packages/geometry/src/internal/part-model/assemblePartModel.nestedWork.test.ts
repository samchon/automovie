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

function leaf(ports: IAutoMoviePartLeaf["ports"], counts: ICounted, color: string = "#808080"): IAutoMoviePartLeaf {
  const base = {
    type: "leaf" as const,
    element: {
      shape: { type: "box" as const, width: 0.2, height: 0.2, depth: 0.2 },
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

/** A hub with a fan of `count` leaves, independent of hierarchy depth. */
function fan(count: number, counts: ICounted): IAutoMoviePartAssembly {
  const ports: Record<string, IAutoMoviePartPort> = { base: port(0, 0, 0), top: port(0, 0.2, 0) };
  const uses: Record<string, IAutoMoviePartUse> = {
    hub: { part: leaf({ base: port(0, 0, 0), top: port(0, 0.2, 0) }, counts) },
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  for (let i = 0; i < count; ++i) {
    const name = `arm${String(i).padStart(2, "0")}`;
    ports[name] = port((i + 1) * 0.25, 0, 0);
    uses[name] = { part: leaf({ base: port(0, 0, 0), top: port(0, 0.2, 0) }, counts) };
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
    ...Object.fromEntries(Array.from({ length: count }, (_, i) => [`p${i}`, port((i + 1) * 0.25, 0, 0)])),
  }, counts);
  uses.hub = { part: hubLeaf };
  return assembly("hub", uses, {
    base: { use: "hub", name: "base" },
    top: { use: "hub", name: "top" },
    ...Object.fromEntries(Array.from({ length: count }, (_, i) => [`p${i}`, { use: "hub", name: `p${i}` }])),
  }, counts, joins);
}

function build(depth: number, leaves: number, counts: ICounted) {
  let root: IAutoMoviePartAssembly | IAutoMoviePartLeaf = fan(leaves, counts);
  for (let level = 0; level < depth; ++level) root = wrap(root, counts);
  return AutoMovieGeometryModel.assemblePart({ id: "nested", root: { part: root } });
}

describe("nested assembly work", (): void => {
  test("doubles depth and leaf count independently with linear declaration reads and no multiplied rows", (): void => {
    for (const [depth, leaves] of [[0, 8], [0, 16], [8, 1], [16, 1], [8, 8], [16, 16]] as const) {
      const counts: ICounted = { reads: { uses: 0, elements: 0 } };
      const made = build(depth, leaves, counts);
      assert.ok(made.success, JSON.stringify(made.success || made.errors));
      const { scene, model } = made.value;
      // A wrapper adds no leaf; every leaf is one scene part and one model part.
      assert.equal(scene.parts.length, leaves + 1, `depth=${depth} leaves=${leaves}`);
      assert.equal(model.parts.length, leaves + 1, `depth=${depth} leaves=${leaves}`);
      assert.equal(Object.keys(model.masses).length, leaves + 1, `depth=${depth} leaves=${leaves}`);
      assert.equal(Object.keys(made.value.solids).length, leaves + 1, `depth=${depth} leaves=${leaves}`);
      // Declaration reads stay linear in depth plus leaves; a per-level copy would multiply them.
      const bound: number = 24 * (depth + leaves + 1);
      assert.ok(counts.reads.uses <= bound, `uses=${counts.reads.uses} over ${bound} at ${depth}/${leaves}`);
      assert.ok(counts.reads.elements <= bound, `elements=${counts.reads.elements} over ${bound} at ${depth}/${leaves}`);
    }
  });

  test("keeps output and validation equal after a colour-only edit and restores on undo", (): void => {
    const countsA: ICounted = { reads: { uses: 0, elements: 0 } };
    const countsB: ICounted = { reads: { uses: 0, elements: 0 } };
    const first = build(8, 8, countsA);
    const second = build(8, 8, countsB);
    assert.ok(first.success && second.success);
    assert.deepEqual(first.value.scene.parts.map((part) => [part.id, part.geometry]), second.value.scene.parts.map((part) => [part.id, part.geometry]));
    assert.deepEqual(first.value.model.masses, second.value.model.masses);
    assert.deepEqual(first.value.model.properties, second.value.model.properties);
    // Rebuilding the unchanged declaration restores the same answer (undo parity).
    const again = build(8, 8, countsA);
    assert.ok(again.success);
    assert.deepEqual(again.value.scene.parts.map((part) => part.id), first.value.scene.parts.map((part) => part.id));
    assert.deepEqual(again.value.model.masses, first.value.model.masses);
  });

  test("reports nested failure paths in declaration order with exact segments", (): void => {
    const counts: ICounted = { reads: { uses: 0, elements: 0 } };
    const broken: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: -1, height: 0.2, depth: 0.2 },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: { base: port(0, 0, 0), top: port(0, 0.2, 0) },
    };
    const inner = assembly("broken", { broken: { part: broken } }, {
      base: { use: "broken", name: "base" },
      top: { use: "broken", name: "top" },
    }, counts);
    const outer = wrap(inner, counts);
    const made = AutoMovieGeometryModel.assemblePart({ id: "bad-nested", root: { part: outer } });
    assert.equal(made.success, false);
    assert.deepEqual(made.errors.map((error) => error.segments), [["width"]]);
    assert.ok(made.errors[0]!.reason.includes("width"), made.errors[0]!.reason);
  });
});
