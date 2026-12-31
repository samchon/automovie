import type {
  IAutoMovieModelShapePattern,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";

const box = { type: "box", width: 2, height: 2, depth: 2 } as const;
const axis: IAutoMovieModelShapePattern.IRosette = {
  type: "rosette", at: { part: null }, count: 2, divergence: 180,
  radius: { inner: 4, outer: 4 }, pitch: { inner: 0, outer: 0 },
};
const rule: IAutoMovieModelShapePattern.IScatter = { type: "scatter", seed: 3, place: axis };

function leaf(
  change: Partial<IAutoMovieModelShapePattern.IScatter> = {},
  weight: IAutoMoviePartLeaf.Weight = { type: "drawing" },
): IAutoMoviePartLeaf {
  return {
    type: "leaf", ports: {},
    element: {
      shape: { type: "pattern", element: box, rule: { ...rule, ...change } },
      weight, color: "#112233", roughness: 0.5,
    },
  };
}

test("leaf scatter binds the element and the local axis before measuring the drawing", () => {
  const cell = { dimension: "cell" };
  const reach = { dimension: "reach" };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "rose",
    root: {
      draw: { family: "rose", units: { cell: "m", reach: "m" }, fixed: { cell: 0.02, reach: 0.05 } },
      part: {
        type: "leaf", ports: {},
        element: {
          shape: {
            type: "pattern", element: { type: "box", width: cell, height: cell, depth: cell },
            rule: { ...rule, place: { ...axis, radius: { inner: reach, outer: reach } } },
          },
          weight: { type: "drawing" }, material: "fabric",
        },
      },
    },
  });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  const { model, scene, solids, unknownMass } = made.value;
  assert.equal(model.parts.length, 1);
  const geometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  assert.equal(geometry.mesh.indices?.length, 72);
  const bounds = AutoMovieGeometryModel.restExtent(scene.parts);
  for (const sign of [-1, 1]) {
    const point = sign < 0 ? bounds.min : bounds.max;
    assert.ok(Math.abs(point.x - sign * 0.01) < 1e-15);
    assert.ok(Math.abs(point.y - sign * 0.01) < 1e-15);
    assert.ok(Math.abs(point.z - sign * 0.06) < 1e-15);
  }
  assert.equal(model.cells.size, 0);
  assert.deepEqual(solids, {});
  assert.deepEqual(model.masses, {});
  assert.equal(model.properties, null);
  assert.deepEqual(unknownMass, []);
});

test("leaf scatter applies the turned axis and reach once and keeps a drawing on a weight error", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "rose", root: { part: leaf({
      place: { ...axis, at: { part: null, offset: { y: 5 }, turn: { y: 90 }, reach: { z: 2 } } },
    }, { type: "measured", kg: 2 }) },
  });
  assert.ok(!made.success && made.value);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments]), [
    ["unsupported", ["root", "element", "weight"]],
  ]);
  const bounds = AutoMovieGeometryModel.restExtent(made.value.model.parts);
  assert.ok(Math.abs(bounds.min.x + 3) < 1e-14 && Math.abs(bounds.max.x - 7) < 1e-14);
  assert.ok(Math.abs(bounds.min.z + 1) < 1e-14 && Math.abs(bounds.max.z - 1) < 1e-14);
  assert.deepEqual([bounds.min.y, bounds.max.y], [4, 6]);
  assert.deepEqual(made.value.solids, {});
  assert.deepEqual(made.value.unknownMass, []);
  assert.equal(made.value.model.properties, null);
});

test("leaf scatter varies by course key and shares only the unplaced element", () => {
  function tones(keys: string[], seed: number): Map<string, number> {
    let builds = 0;
    const made = AutoMovieGeometryModel.assemblePart({
      id: "row",
      formsOf(request) {
        ++builds;
        assert.equal(request.physical, false);
        assert.deepEqual(request.shape, box);
        return AutoMovieGeometryModel.buildForms(request);
      },
      root: { part: {
        type: "assembly", base: "frame", joins: {},
        uses: {
          frame: { part: { type: "frame", ports: {} } },
          rose: {
            part: leaf({ seed, vary: { tone: 0.5 } }),
            course: { shape: { type: "circle" }, keys, count: keys.length },
          },
        },
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    assert.equal(builds, 1);
    const out = new Map<string, number>();
    for (const { name, geometry } of made.value.model.parts) {
      assert.equal(geometry.type, "mesh");
      const colors = geometry.mesh.colors;
      assert.ok(colors && colors.length > 0);
      assert.notEqual(colors[0], colors[colors.length / 2]);
      out.set(name!, colors[0]!);
    }
    assert.equal(new Set(out.values()).size, keys.length);
    return out;
  }
  const first = tones(["a", "b", "c"], 3);
  assert.deepEqual(tones(["c", "a", "b"], 3), first);
  assert.notDeepEqual(tones(["a", "b", "c"], 4), first);
});

test("leaf scatter reports unresolved hosts and invalid counts in order and keeps its sibling", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "group", root: { part: {
      type: "assembly", base: "support", joins: {},
      uses: {
        support: { part: leaf() },
        bad: {
          part: leaf({ seed: -1, place: { ...axis, count: 0, at: { part: "support" } } }),
          copies: [{ key: "one", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
        },
      },
    } },
  });
  assert.ok(!made.success && made.value);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments.slice(-1)[0]]), [
    ["range", "seed"], ["range", "count"], ["reference", "part"],
  ]);
  assert.deepEqual(made.value.model.parts.map((p) => p.name), ["support"]);
  for (const place of [
    { type: "cover", part: "host", index: 1, pitch: 0 },
    { type: "twigs", part: "host", count: 2, start: 0, pitch: 0 },
  ] as const) {
    const bad = AutoMovieGeometryModel.assemblePart({ id: "alone", root: { part: leaf({ place }) } });
    assert.ok(!bad.success && bad.value);
    assert.deepEqual(bad.errors.map(({ kind, segments }) => [kind, segments]), [
      ["reference", ["root", "element", "shape", "rule", "place", "part"]],
    ]);
    assert.deepEqual(bad.value.model.parts, []);
  }
});

test("leaf scatter keeps contacts, repeat frames and nested anchors inside the leaf scope", () => {
  for (const at of [
    { part: null, contact: "stop" },
    { part: null, copy: "first" },
    { part: null, facing: { out: { x: 0, y: 1, z: 0 }, along: { to: { part: "post" } } } },
  ] as const) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "rose", root: { part: leaf({ place: { ...axis, at } }) },
    });
    assert.ok(!made.success && made.value);
    assert.deepEqual(made.value.model.parts, []);
    assert.deepEqual(made.errors.map(({ kind, value }) => [kind, value]), [
      ["reference", "contact" in at ? at.contact : "copy" in at ? at.copy : "post"],
    ]);
  }
});

test("leaf scatter shares an unchanged mesh across explicit copies and retains each placement", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "pair", root: { part: {
      type: "assembly", base: "frame", joins: {},
      uses: {
        frame: { part: { type: "frame", ports: {} } },
        rose: { part: leaf(), copies: [
          { key: "left", frame: { xyz: [-3, 0, 0], xyzw: [0, 0, 0, 1] } },
          { key: "right", frame: { xyz: [3, 0, 0], xyzw: [0, 0, 0, 1] } },
        ] },
      },
    } },
  });
  assert.ok(made.success);
  const [left, right] = made.value.model.parts;
  assert.ok(left && right);
  assert.equal(left.geometry, right.geometry);
  assert.deepEqual([left.transform?.translation.x, right.transform?.translation.x], [-3, 3]);
  assert.notEqual(left.id, right.id);
});

test("leaf scatter cannot be copied as an independent element", () => {
  const shape = { type: "pattern", element: box, rule } as const;
  const raw = AutoMovieGeometryModel.buildForms({ shape, physical: false });
  assert.ok(!raw.success && raw.value === null);
  const nested = AutoMovieGeometryModel.assemblePart({
    id: "nested", root: { part: {
      type: "leaf", ports: {},
      element: { shape: { type: "pattern", element: shape, rule }, weight: { type: "drawing" } },
    } },
  });
  assert.ok(!nested.success && nested.value);
  assert.deepEqual(nested.value.model.parts, []);
  assert.deepEqual(nested.errors.map((error) => error.via?.[0]?.segments), [
    ["root", "element", "shape", "element"],
  ]);
});

test("leaf scatter carries a scaled beam through a compiled reference and respects a declared measurement", () => {
  const stem = { length: 2, radius: 0.1, stiffness: 1e9, density: 500, damping: 0.1 };
  const child = AutoMovieGeometryModel.assemblePart({
    id: "child", reference: true, root: { part: leaf({ stem }), scale: 2 },
  });
  assert.ok(child.success);
  // Half the area of a cube of side four.
  const generated = { ...stem, length: 4, radius: 0.2, tip: 0.2, leaves: 48 };
  assert.deepEqual(child.value.scene.stems, { child: generated });
  const measured = { ...generated, length: 3 };
  for (const override of [false, true]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "parent", resolveCompiled: () => child.value,
      formsOf() { assert.fail("The reference already carries its drawing."); },
      root: {
        part: {
          type: "assembly", base: "insert", joins: {},
          uses: { insert: { part: { type: "reference", target: "part-model", id: "child" } } },
        },
        ...(override && { stems: { insert: measured } }),
      },
    });
    assert.ok(made.success);
    const { view } = createCachedModelHarness();
    const published = AutoMovieGeometryModel.publishPart(view, made.value, 1);
    const beams = view.product(published, { type: "beams" });
    assert.ok(beams.success);
    const id = made.value.model.parts[0]!.id;
    assert.deepEqual(made.value.model.stems, { [id]: generated });
    assert.deepEqual(beams.value, { [id]: override ? measured : generated });
  }
});

const generatedStem = {
  length: 2, radius: 0.25, tip: 0.125, stiffness: 1e9, density: 500, damping: 0.1,
};
const measuredBeam = {
  length: 2, radius: 0.25, tip: 0.125, stiffness: 1e9, density: 500, leaves: 0.5, damping: 0.1,
};

test("leaf scatter keeps its drawing and reports every bad stem field in order", () => {
  const stem = { length: { dimension: "missing" }, radius: 0, stiffness: 1e9, density: -1, damping: 1 };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "rose", root: { part: {
      type: "leaf", ports: {}, element: {
        shape: { type: "pattern", element: box, rule: { ...rule, stem } },
        weight: { type: "drawing" },
      },
    } },
  });
  assert.ok(!made.success && made.value);
  assert.deepEqual(made.errors.map(({ segments }) => segments),
    ["length", "radius", "density", "damping"].map((key) => ["root", "element", "shape", "rule", "stem", key]));
  assert.equal(made.value.model.parts[0]?.geometry.type, "mesh");
  assert.deepEqual(made.value.model.stems, {});
});

test("leaf scatter prepares a varied element once and measures only a requested area", () => {
  for (const count of [1, 8, 16]) for (const measured of [false, true]) {
    let builds = 0;
    let geometryReads = 0;
    let areaReads = 0;
    let lengthReads = 0;
    const made = AutoMovieGeometryModel.assemblePart({
      id: "row",
      formsOf(request) {
        ++builds;
        const built = AutoMovieGeometryModel.buildForms(request);
        if (!built.success) return built;
        return { ...built, value: built.value.map((form) => ({
          ...form,
          get geometry() {
            ++geometryReads;
            return form.geometry;
          },
          get oneSided() {
            ++areaReads;
            return form.oneSided;
          },
        })) };
      },
      root: {
        stems: { rose: { ...measuredBeam, get length() {
          ++lengthReads;
          return measuredBeam.length;
        } } },
        part: {
          type: "assembly", base: "frame", joins: {},
          uses: {
            frame: { part: { type: "frame", ports: {} } },
            rose: {
              part: leaf({ vary: { tone: 0.5 }, ...(measured && { stem: generatedStem }) }),
              course: { shape: { type: "circle" }, count },
            },
          },
        },
      },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const { parts, stems } = made.value.model;
    assert.equal(parts.length, count);
    assert.deepEqual([builds, geometryReads, areaReads, lengthReads], [1, 1, measured ? 1 : 0, 0]);
    const tones = new Set<number>();
    for (const part of parts) {
      assert.equal(part.geometry.type, "mesh");
      tones.add(part.geometry.mesh.colors![0]!);
      assert.equal(stems[part.id]?.leaves, measured ? 12 : undefined);
    }
    assert.equal(tones.size, count);
    const result = AutoMovieGeometryPartLaws.beams(made.value);
    assert.ok(result.success);
    assert.equal(lengthReads, 1);
    assert.notEqual(result.value, stems);
    assert.equal(Object.keys(result.value).length, count);
    for (const part of parts) {
      assert.deepEqual(result.value[part.id], measuredBeam);
      assert.equal(result.value[part.id], result.value[parts[0]!.id]);
      assert.equal(stems[part.id]?.leaves, measured ? 12 : undefined);
    }
  }
});

test("leaf scatter scales measured lengths and areas through nested uses", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "row", root: { scale: 2, part: {
      type: "assembly", base: "rose", joins: {},
      uses: { rose: { part: leaf(), scale: 3, stems: { ".": measuredBeam } } },
    } },
  });
  assert.ok(made.success);
  const result = AutoMovieGeometryPartLaws.beams(made.value);
  assert.ok(result.success);
  assert.deepEqual(result.value, { [made.value.model.parts[0]!.id]: {
    ...measuredBeam, length: 12, radius: 1.5, tip: 0.75, leaves: 18,
  } });
});

test("leaf scatter retains generated rows through a refused measurement, an edit and undo", () => {
  function child() {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "child", reference: true, root: { part: leaf({ stem: generatedStem }) },
    });
    assert.ok(made.success);
    return made.value;
  }
  const saved = child();
  assert.equal(AutoMovieGeometryPartLaws.beams(saved).value, saved.model.stems);
  for (const change of [
    { length: 3 },
    { length: { dimension: "absent" }, density: -1, leaves: Infinity, damping: 1 },
    { length: 4 },
    { length: 3 },
  ]) {
    function insert(record: typeof saved) {
      const made = AutoMovieGeometryModel.assemblePart({
        id: "parent", resolveCompiled: () => record,
        formsOf() { assert.fail("An edit to a measurement cannot rebuild the drawing."); },
        root: {
          part: {
            type: "assembly", base: "insert", joins: {},
            uses: { insert: { part: { type: "reference", target: "part-model", id: "child" } } },
          },
          stems: { insert: { ...measuredBeam, ...change } },
        },
      });
      assert.ok(made.success);
      return made.value;
    }
    const retained = insert(saved);
    const beams = AutoMovieGeometryPartLaws.beams(retained);
    assert.deepEqual(beams, AutoMovieGeometryPartLaws.beams(insert(child())));
    const id = retained.model.parts[0]!.id;
    if (typeof change.length === "number") {
      assert.ok(beams.success);
      assert.equal(beams.value[id]?.length, change.length);
    } else {
      assert.ok(!beams.success);
      assert.equal(beams.value, retained.model.stems);
      assert.deepEqual(beams.errors.map(({ segments }) => segments),
        ["length", "density", "leaves", "damping"].map((key) => ["root", "stems", "insert", key]));
    }
    assert.equal(retained.model.stems[id]?.leaves, 12);
    assert.equal(saved.model.stems.child?.length, 2);
  }
});
