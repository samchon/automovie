import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createDatabase } from "../../records/createDatabase";
import { read } from "../../test/read";
import { applyPartLookMap } from "./applyPartLookMap";
import { registerPartModelQueries } from "./registerPartModelQueries";

function lattice(element: IAutoMoviePartLeaf.Shape, pitch: number): IAutoMoviePartLeaf.Shape {
  return {
    type: "pattern",
    element,
    rule: {
      type: "lattice",
      step: { x: pitch, y: 0, z: 0 },
      row: { x: 0, y: 1, z: 0 },
      fill: { rows: 1, columns: 2 },
    },
  };
}

function repeated(shape: IAutoMoviePartLeaf.Shape, count: number, drawing = false): IAutoMoviePartUse {
  return {
    part: {
      type: "leaf",
      ports: {},
      element: {
        shape, color: "#ababab", roughness: 0.4,
        weight: drawing ? { type: "drawing" } : { type: "measured", kg: 0.5 },
      },
    },
    copies: Array.from({ length: count }, (_, i) => ({
      key: String(i),
      frame: { xyz: [0, i, 0], xyzw: [0, 0, 0, 1] },
    })),
  };
}

function assembly(id: string, uses: Record<string, IAutoMoviePartUse>): IAutoMoviePartModel {
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly", base: "base", joins: {},
        uses: { base: { part: { type: "frame", ports: {} } }, ...uses },
      },
    },
  };
}

function openTerms() {
  let builds = 0;
  let hits = 0;
  const db = createDatabase({
    observe({ name, type }) {
      if (name !== "partModel.forms") return;
      if (type === "execute") ++builds;
      if (type === "reuse") ++hits;
    },
  });
  const queries = registerPartModelQueries(db);
  function compile(model: IAutoMoviePartModel) {
    assert.ok(db.submit("", [model]).success);
    return db.bind("", [])({ selection: { target: "part-model", id: model.id } },
      (context) => queries.compile(context, { id: model.id }));
  }
  return {
    db, queries, compile,
    builds: () => builds,
    hits: () => hits,
    check(model: IAutoMoviePartModel, expected: number): NonNullable<ReturnType<typeof compile>["value"]> {
      const result = compile(model);
      assert.equal(builds, expected);
      const fresh = openTerms();
      try {
        assert.deepEqual(result, fresh.compile(model));
      } finally {
        fresh.db.close();
      }
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      return result.value;
    },
  };
}

test.each([8, 16])("builds distinct terms once at N and 2N across %i nested placements and spaces", (count) => {
  const terms = openTerms();
  const rows = (id: string, pitch: number, width: number) => {
    const pair = lattice({ type: "box", width, height: 0.25, depth: 0.25 }, 1);
    return assembly(id, { rows: repeated(lattice(pair, pitch), count) });
  };
  try {
    const original = terms.check(rows("wall", 2, 0.25), 3);
    // Keep this edition eligible across both edits, beyond the one-edit undo window.
    const pin = terms.db.pin("");
    assert.equal(original.model.parts.length, 4 * count);
    assert.equal(original.model.properties?.mass, count / 2);
    const hits = terms.hits();
    terms.check(rows("other", 2, 0.25), 3);
    assert.equal(terms.hits() - hits, 3);
    const changed = terms.check(rows("other", 3, 0.25), 4);
    assert.notDeepEqual(changed.model.parts, original.model.parts);
    terms.check(rows("other", 3, 0.125), 7);
    assert.deepEqual(terms.check(rows("other", 3, 0.25), 7), changed);
    assert.deepEqual(terms.check(rows("wall", 2, 0.25), 7), original);
    pin.release();
    const beforeSpace = terms.hits();
    const placed = read(terms.db, (context) => terms.queries.space(context, {
      space: {
        type: "space", id: "yard",
        places: [{
          name: "wall", use: rows("wall", 2, 0.25).root,
          frame: { xyz: [3, 0, 0], xyzw: [0, 0, 0, 1] },
        }],
      },
      replaced: [],
    }));
    assert.ok(placed.success);
    assert.equal(placed.value.occurrences[0]!.compiled.model.parts.length, 4 * count);
    assert.equal(terms.hits() - beforeSpace, 3);
    assert.equal(terms.builds(), 7);
    const extra = [...terms.db.store.records.values()]
      .filter((item) => item.query.name === "partModel.forms")
      .flatMap((item) => Object.keys(item.key.input as object))
      .filter((key) => key === "withinForms" || key === "elementForms");
    assert.deepEqual(extra, []);
  } finally {
    terms.db.close();
  }
});

test("retains growth envelopes by geometry and separates physical demands and relative frames", () => {
  const terms = openTerms();
  const tree = (x: number, solid: boolean) => {
    const tube: IAutoMoviePartLeaf.Shape = {
      type: "tube", segments: 24,
      stations: [{ y: 0, outer: 0.02, inner: 0.016 }, { y: 0.1, outer: 0.02, inner: 0.016 }],
    };
    const sphere = { type: "sphere", radius: 0.5 } as const;
    const growth = (seed: number, offset: number) => repeated({
      type: "pattern",
      rule: {
        type: "growth", seed, first: "stem", radius: 0.01, rounds: 1,
        limbs: { stem: { length: 0.08, taper: 0.2, gnarl: 0, twist: 0, sections: 2 } },
        within: { shape: sphere, at: { x: offset } },
      },
    }, 1, true);
    return assembly("garden", {
      a: repeated(lattice(tube, 0.1), 1),
      b: repeated(lattice(tube, 0.25), 1),
      c: growth(1, 0),
      d: growth(2, x),
      ...(solid && { ball: repeated(sphere, 1) }),
    });
  };
  try {
    const first = terms.check(tree(0, false), 6);
    // Each measured half kilogram is distributed over two rings of 24 cells.
    assert.ok(nclose(first.model.properties!.mass, 1, 1e-12));
    terms.check(tree(0.1, false), 7);
    assert.deepEqual(terms.check(tree(0, false), 7), first);
    assert.ok(nclose(terms.check(tree(0, true), 8).model.properties!.mass, 1.5, 1e-12));
    assert.deepEqual(terms.check(tree(0, false), 8), first);
  } finally {
    terms.db.close();
  }
});

test("places each cached nested failure at its own use and keeps the valid sibling", () => {
  const terms = openTerms();
  const make = (id: string, width: number) => {
    const box = { type: "box", width, height: 0.1, depth: 0.1 } as const;
    const outer = lattice(lattice(box, 1), 2);
    return assembly(id, {
      a: repeated(outer, 2), b: repeated(outer, 1),
      good: repeated({ ...box, width: 0.1 }, 1),
    });
  };
  try {
    for (const id of ["first", "second"]) {
      const location = { file: id + ".ts", line: 4, column: 1 };
      const model = { ...make(id, -0.1), location };
      const bad = terms.compile(model);
      const fresh = openTerms();
      try {
        assert.deepEqual(bad, fresh.compile(model));
      } finally {
        fresh.db.close();
      }
      assert.ok(!bad.success && bad.value !== null);
      assert.equal(bad.value.model.parts.length, 1);
      const direct = AutoMovieGeometryModel.assemblePart({ id, root: model.root });
      assert.ok(!direct.success);
      const names = ["a", "a", "b"];
      const copies = [0, 1, 0];
      assert.deepEqual(direct.errors.filter((item) => item.segments.at(-1) === "width")
        .map((item) => [...(item.via ?? []).flatMap((hop) => hop.segments), ...item.segments]),
      names.map((name, i) => [
        "root", "uses", name, "copies", copies[i], "element", "shape", "element", "element", "width",
      ]));
      const faults = bad.errors.filter((item) => item.segments.at(-1) === "width");
      const paths = faults.map((item) => item.segments);
      assert.deepEqual(paths, names.map((name) => [
        "root", "part", "uses", name, "part", "element", "shape", "element", "element", "width",
      ]));
      assert.deepEqual(faults.map((item) => item.iterations), copies.map((i) => [i]));
      for (const fault of faults) {
        assert.equal(fault.value, -0.1);
        assert.deepEqual(fault.sources, [location]);
      }
      const parent: IAutoMoviePartModel = {
        type: "part-model", id: "parent",
        root: { part: { type: "reference", target: "part-model", id } },
      };
      assert.ok(terms.db.submit("", [parent, model]).success);
      const nested = terms.db.bind("", [])({ selection: { target: "part-model", id: parent.id } },
        (context) => terms.queries.compile(context, { id: parent.id }));
      assert.ok(!nested.success);
      const forwarded = nested.errors.filter((item) => item.segments.at(-1) === "width");
      assert.deepEqual(forwarded.map((item) => item.segments), paths.map((path) => ["root", "part", ...path]));
      assert.deepEqual(forwarded.map((item) => item.iterations), copies.map((i) => [i]));
      for (const fault of forwarded) {
        assert.equal(fault.value, -0.1);
        assert.deepEqual(fault.sources, [location]);
      }
      assert.equal(terms.builds(), 4);
    }
    assert.equal(terms.check(make("second", 0.1), 6).model.parts.length, 13);
  } finally {
    terms.db.close();
  }
});

function panels(size: number, ink: `#${string}`, depth: number, side: string): IAutoMoviePartModel {
  const tile = (edge: string, zone: string, color: `#${string}`, thickness: number): IAutoMoviePartUse => ({
    part: {
      type: "leaf",
      element: {
        shape: {
          type: "extrusion",
          depth: thickness,
          outer: [],
          keyedOuter: {
            start: { x: 0, y: 0 },
            closed: true,
            segments: [
              { key: "bottom", type: "line", to: { x: 0.1, y: 0 } },
              { key: edge, type: "line", to: { x: 0.1, y: 0.1 } },
              { key: "top", type: "line", to: { x: 0, y: 0.1 } },
              { key: "left", type: "line", to: { x: 0, y: 0 } },
            ],
          },
          paintZones: [{ id: zone, segment: edge, color }],
        },
        color: "#eeeeee",
        roughness: 0.5,
        weight: { type: "measured", kg: 0.2 },
      },
      ports: {},
    },
  });
  const count = size / 2;
  return {
    type: "part-model",
    id: "panels",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: { type: "frame", ports: {} } },
          panel: {
            ...tile("front", "stripe", ink, 0.02),
            course: {
              shape: { type: "line", along: "x", align: "min", length: size },
              count,
              keys: Array.from({ length: count }, (_, i) => `key[${i}]`),
            },
          },
          panel2: {
            ...tile(side, "trim", "#2244cc", depth),
            mirror: "x",
            course: {
              shape: { type: "line", along: "y", align: "min", length: size },
              count,
              first: 10,
            },
          },
        },
        joins: {},
      },
    },
  };
}

test.each([8, 16])("builds distinct terms once at N and 2N with %i keyed and numbered occurrences", (size) => {
  let builds = 0;
  using compiler = new AutoMovieCompiler({
    observe({ name, type }) {
      if (type === "execute" && name === "partModel.forms") ++builds;
    },
  });
  const ref = { target: "part-model", id: "panels" } as const;
  const check = (ink: `#${string}`, depth: number, side: string, expected: number) => {
    const model = panels(size, ink, depth, side);
    assert.ok(compiler.parts.replace([model]).success);
    const scene = compiler.model.product(ref, { type: "scene" });
    assert.ok(scene.success, JSON.stringify(scene.success ? [] : scene.errors));
    assert.deepEqual(compiler.model.product(ref, { type: "scene" }), scene);
    assert.equal(builds, expected);
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.parts.replace([model]).success);
    assert.deepEqual(scene, fresh.model.product(ref, { type: "scene" }));
    const colors = new Map(scene.value.materials.map((m) => [m.id, m.baseColor.hex]));
    const groups = scene.value.drawingGroups ?? [];
    const painted = groups.filter((group) => group.zoneId !== undefined);
    assert.equal(painted.length, size);
    for (let i = 0; i < size / 2; ++i) {
      for (const [name, zone, color] of [
        [`panel[key[${i}]]`, "stripe", ink],
        [`panel2${10 + i}`, "trim", "#2244cc"],
      ] as const) {
        const group = painted.find((item) => item.occurrence[1] === name);
        assert.ok(group && group.material !== null);
        assert.equal(group.zoneId, zone);
        assert.equal(colors.get(group.material), color);
        const base = groups.find((item) => item.occurrence[1] === name && item.zoneId === undefined);
        assert.ok(base && base.material !== null);
        assert.equal(colors.get(base.material), "#eeeeee");
      }
    }
    return scene.value;
  };
  const original = check("#cc2222", 0.02, "east", 1);
  check("#11aa44", 0.02, "east", 1);
  check("#11aa44", 0.02, "outside", 1);
  check("#11aa44", 0.03, "outside", 2);
  assert.deepEqual(check("#cc2222", 0.02, "east", 2), original);

  // One palette used by many emitted chunks costs one index pass over its zones.
  const groups = original.drawingGroups!.filter((group) => group.zoneId !== undefined);
  let reads = 0;
  const paintZones = groups.map((_, i) => ({
    get id() { ++reads; return String(i); },
    segment: String(i),
    color: i % 2 === 0 ? "#663399" : "#ff6600",
  }));
  const drawingGroups = groups.map((group, i) => ({
    ...group, occurrence: [original.id], zoneId: String(i),
  }));
  const painted = applyPartLookMap(original, new Map([
    [JSON.stringify([original.id]), { paintZones }],
  ]), { occurrences: [], drawingGroups });
  assert.equal(reads, size);
  for (const [i, group] of painted.drawingGroups!.entries()) {
    assert.equal(painted.materials.find((m) => m.id === group.material)?.baseColor.hex, paintZones[i]!.color);
  }
});
