import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieFormExpectation,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IEnvironmentInput } from "../environment-runtime/IEnvironmentInput";
import { environmentKey } from "../environment-runtime/environmentKey";
import { environmentLayout } from "../environment-runtime/environmentLayout";
import { placedModelPath } from "../environment-runtime/placedModelPath";
import { pathNode } from "../path-tree/pathNode";
import { identity } from "../rigid-transforms/transform/identity";
import { createModel } from "../test/engine/createModel";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { digestTestContent } from "../test/model/digestTestContent";
import { widgetModel } from "../test/model/widgetModel";
import { DRAWN_PRODUCTS } from "./DRAWN_PRODUCTS";
import type { IModelRecord } from "./IModelRecord";
import type { IModelTables } from "./IModelTables";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { MODEL_PRODUCTS } from "./MODEL_PRODUCTS";
import { MODEL_TABLES } from "./MODEL_TABLES";
import { installModel } from "./installModel";
import { modelKey } from "./modelKey";
import { assembleModel } from "./assembleModel";
import { ModelIssues } from "./ModelIssues";
import { modelForms } from "../model-form/modelForms";
import { modelImpact } from "./modelImpact";
import { modelSurfaceFrame } from "./modelSurfaceFrame";
import { posedPoint } from "./posedPoint";
import { providerTablesForDemand } from "./providerTablesForDemand";
import { resolveModelProperties } from "./resolveModelProperties";

describe("installModel products, findings, isolation, and caching", () => {
  test("a missing sweep solver leaves static tables usable and never reports clearance", () => {
    const { set, view } = createCachedModelHarness();
    set(widgetModel());
    const prepared = view.prepare("widget", { tables: ["state", "sweep"], sites: [] });
    assert.ok(!prepared.success && prepared.value);
    assert.deepEqual(prepared.errors.map(({ segments, value }) => [segments, value]), [
      [["tables", 1], "sweep"],
    ]);
    const [staticRead, transition] = prepared.value.batch([
      { type: "state", state: {} },
      { type: "sweep", start: {}, end: {}, obstacles: [] },
    ]);
    assert.ok(staticRead.success);
    assert.deepEqual(Object.keys(staticRead.value.state), []);
    assert.ok(!transition.success);
    assert.equal(transition.value, null);
    assert.deepEqual(transition.errors.map(({ segments, value }) => [segments, value]), [
      [["type"], "sweep"],
    ]);
  });

  test("a supplied moving line keeps its material and stays out of the fixed parts across publications", () => {
    const block: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        material: "wood", weight: { type: "measured", kg: 1 },
      },
      ports: {
        origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        end: { frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "pulley",
      root: { part: {
        type: "assembly", base: "base",
        uses: { base: { part: block }, car: { part: block } },
        joins: { slide: {
          type: "slide", range: [0, 1],
          from: { use: "base", name: "end" }, to: { use: "car", name: "origin" },
        } },
        lines: { cable: {
          from: { at: { use: "base", name: "origin" } },
          to: { at: { use: "car", name: "origin" } },
          radius: 0.005, material: "steel",
        } },
      } },
    });
    assert.ok(made.success);
    const { scene, joints, solids, substances, fixedParts, model } = made.value;
    const offers = { scene, joints, solids, substances, fixedParts, lines: model.spans };
    const product = (_source: unknown, { type }: { type: keyof typeof offers }) =>
      ({ success: true as const, value: offers[type] });
    const { view } = createCachedModelHarness(undefined, [{
      products: { "part-model": ["scene", "joints", "solids", "substances", "fixedParts", "lines"] },
      install: () => () => ({ product: product as IAutoMovieCompilerModel["product"] }),
    }]);
    const source = { target: "part-model", id: "pulley" } as const;
    const original = view.compile(source);
    assert.ok(original.success);
    const preparation = { tables: ["span"], sites: [] } as const;
    const reader = view.prepare(original.value, preparation);
    assert.ok(reader.success);
    const at = (slide: number) => ({ type: "span", line: "cable", state: { slide: [slide] } } as const);
    const [rest, pulled, again] = reader.value.batch([at(0), at(0.75), at(0)]);
    assert.ok(rest.success && pulled.success);
    assert.equal(rest.value.span.length, 1);
    assert.equal(pulled.value.span.length, 1.25);
    assert.deepEqual(rest, again);
    const ids = scene.parts.map(({ id }) => id);
    const base = ids.filter((id) => id !== "cable" && !joints[0]!.parts.includes(id));
    assert.equal(base.length, 1);
    assert.ok(substances.wood && substances.steel);
    assert.deepEqual([source, original.value].map((where) => ({
      fixed: view.product(where, { type: "fixedParts" }).value,
      steel: view.product(where, { type: "substances" }).value?.steel?.id,
    })), [{ fixed: base, steel: "steel" }, { fixed: base, steel: "steel" }]);

    // Changing only the table leaves the retained reader and its drawing intact.
    offers.lines = [];
    const cleared = view.compile(source);
    assert.ok(cleared.success);
    assert.notEqual(cleared.value.key, original.value.key);
    assert.deepEqual(cleared.value.model.spans, []);
    assert.deepEqual(reader.value.read(at(0.75)), pulled);
    offers.lines = model.spans;
    const restored = view.compile(source);
    assert.ok(restored.success);
    assert.equal(restored.value.key, original.value.key);
  });

  test("a malformed swatch leaves the shapes and other materials available", () => {
    const { set, view } = createCachedModelHarness();
    const shape = { type: "box", width: 1, height: 1, depth: 1 } as const;
    set(widgetModel({ parts: [
      { id: "post", shape, color: "invalid", opacity: 0.4 },
      { id: "base", shape, color: "#654321" },
    ] }));
    const result = view.compile("widget");
    assert.ok(!result.success && result.value);
    assert.ok(result.errors.some(({ producer, segments, value }) =>
      producer === "model.assembly" && segments.at(-1) === "color" && value === "invalid"));
    const { parts, materials } = result.value.model;
    assert.equal(parts.length, 2);
    assert.equal(materials.find(({ id }) => id === "base")!.baseColor.hex, "#654321");
    assert.equal(materials.find(({ id }) => id === "post")!.opacity, 0.4);
  });

  test("a mounted product carries the wearer's warning exactly once across edits and failures", () => {
    const { set, view } = createCachedModelHarness();
    const shape = { type: "box", width: 1, height: 1, depth: 1 } as const;
    const wearer = (stated: boolean) => widgetModel({
      id: "carrier",
      parts: [{ id: "seat", shape, color: "#121212", ...(stated && { roughness: 0.5 }) }],
      sites: [{ id: "top", at: { part: "seat", align: { y: "max" } } }],
    });
    const mounted = (id: string) => widgetModel({
      parts: [{ id: "load", shape, color: "#343434", roughness: 0.5 }],
      attachment: {
        wearer: { type: "reference", target: "model", id: "carrier" },
        id, target: "site",
        frame: identity(),
      },
    });
    set(wearer(true));
    set(mounted("top"));
    const original = view.compile("widget");
    assert.ok(original.success);
    assert.deepEqual(original.warnings ?? [], []);
    set(wearer(false));
    const carrier = view.compile("carrier");
    assert.ok(carrier.success);
    assert.deepEqual(carrier.warnings?.map(({ segments }) => segments), [["parts", 0, "roughness"]]);
    for (const answer of [
      view.compile("widget"), view.product("widget", { type: "dimensions" }), view.compile("widget"),
    ]) {
      assert.ok(answer.success);
      assert.deepEqual(answer.warnings, carrier.warnings);
    }
    set(mounted("absent"));
    const missing = view.compile("widget");
    assert.ok(!missing.success && missing.value);
    assert.deepEqual(missing.warnings, carrier.warnings);
    assert.ok(missing.errors.some(({ producer }) => producer === "model.attachment"));
    // Removing the attachment must discard both the old placement and its
    // wearer's findings, even though the load's geometry has not changed.
    set(widgetModel({ parts: mounted("top").parts }));
    const detached = view.compile("widget");
    assert.ok(detached.success);
    assert.deepEqual(detached.warnings ?? [], []);
    assert.notDeepEqual(detached.value.model.parts, original.value.model.parts);
    set(wearer(true));
    set(mounted("top"));
    const restored = view.compile("widget");
    assert.ok(restored.success);
    assert.deepEqual(restored.warnings ?? [], []);
    assert.deepEqual(restored.value.model, original.value.model);
  });

  test("shares assembly searches, tracks nearer misses and restores a child after a cycle", () => {
    const harness = createCachedModelHarness();
    const parent = (id: string, children: readonly string[]): IAutoMovieModelDeclaration =>
      widgetModel({ id, parts: children.map((target, index) => ({
        id: "p" + index,
        shape: { type: "assembly", model: { type: "reference", target: "model", id: target } },
      })) });
    const root = parent("frame", ["left", "right"]);
    harness.set(root);
    for (const side of ["left", "right"]) harness.set(parent(side, ["pin"]));
    const pin = widgetModel({ id: "pin" });
    harness.set(pin);
    const first = harness.view.compile("frame");
    assert.ok(first.success);
    assert.equal(first.value.model.parts.length, 2);
    assert.equal(new Set(harness.members).size, harness.members.length);
    assert.equal(harness.members.filter((key) => key === '["pin"]').length, 1);
    harness.resetCounts();
    assert.ok(harness.view.compile("frame").success);
    const dimensions = harness.view.product("frame", { type: "dimensions" });
    assert.ok(dimensions.success);
    assert.deepEqual(dimensions.value, { width: 1 });
    assert.deepEqual(harness.members, []);
    const scope = [{ type: "model", id: "left" }] as const;
    harness.set(parent("pin", ["frame"]), scope);
    const cycle = harness.view.compile("frame");
    assert.ok(!cycle.success);
    assert.ok(cycle.errors.some(({ reason }) => reason.includes("frame, left, pin, frame")));
    harness.set(pin, scope);
    const restored = harness.view.compile("frame");
    assert.ok(restored.success);
    assert.deepEqual(restored.value.model.parts, first.value.model.parts);
  });

  test("reports all independent bind, assembly, and fit findings in deterministic order with retained partial values", () => {
    const { view } = createCachedModelHarness();
    const multiFault: IAutoMovieModelDeclaration = widgetModel({
      parts: [
        {
          id: "badDim",
          shape: {
            type: "box",
            width: { dimension: "unknown" },
            height: 1,
            depth: 1,
          },
        },
        { id: "dup", shape: { type: "box", width: 1, height: 1, depth: 1 } },
        { id: "dup", shape: { type: "box", width: 2, height: 1, depth: 1 } },
      ],
      fits: [{ parts: ["dup", "ghost"], depth: 0.01 }],
    });

    const expectedFaults = [
      ["model.bind", "reference", ["parts", 0, "shape", "width"]],
      ["model.assembly", "duplicate", ["parts", 2, "id"]],
      ["model.fit", "reference", ["fits", 0, "parts", 1]],
    ];

    const dims = view.product(multiFault, { type: "dimensions" });
    assert.equal(dims.success, false);
    assert.deepEqual(
      dims.errors.map((e) => [e.producer, e.kind, e.segments]),
      expectedFaults,
    );
    assert.deepEqual(dims.value, { width: 1 });

    const prov = view.product(multiFault, { type: "provenance" });
    assert.equal(prov.success, false);
    assert.deepEqual(
      prov.errors.map((e) => [e.producer, e.kind, e.segments]),
      expectedFaults,
    );
    assert.deepEqual(prov.value, {
      bands: {},
      figures: {},
      models: {},
      units: { width: "m" },
    });
  });

  test("preserves live/published/full-record parity, mutation isolation, and cache reuse across edits", () => {
    const harness = createCachedModelHarness();
    const { view, executions, services } = harness;
    harness.set(widgetModel());

    const compiled = view.compile("widget");
    assert.equal(compiled.success, true);
    const liveDims = view.product("widget", { type: "dimensions" });
    const pubDims = view.product(compiled.value, { type: "dimensions" });
    const liveProv = view.product("widget", { type: "provenance" });
    const pubProv = view.product(compiled.value, { type: "provenance" });
    assert.equal(liveDims.success, true);
    assert.equal(pubDims.success, true);
    assert.equal(liveProv.success, true);
    assert.equal(pubProv.success, true);
    assert.deepEqual(liveDims.value, compiled.value.model.dimensions);
    assert.deepEqual(pubDims.value, compiled.value.model.dimensions);
    assert.deepEqual(liveProv.value, compiled.value.model.provenance);
    assert.deepEqual(pubProv.value, compiled.value.model.provenance);

    // Mutating returned values and published model views cannot corrupt cached reads.
    (liveDims.value as Record<string, number>).width = 999;
    (pubDims.value as Record<string, number>).width = 888;
    const partsMutable = compiled.value.model.parts as unknown[];
    partsMutable.splice(0, partsMutable.length);

    harness.resetCounts();
    const rereadLive = view.product("widget", { type: "dimensions" });
    const rereadPub = view.product(compiled.value, { type: "dimensions" });
    const rereadExtent = view.product(compiled.value, { type: "restExtent" });
    assert.equal(rereadLive.success, true);
    assert.equal(rereadPub.success, true);
    assert.equal(rereadExtent.success, true);
    assert.deepEqual(rereadLive.value, { width: 1 });
    assert.deepEqual(rereadPub.value, { width: 1 });
    // Unchanged live read hits cache with zero form or assembly work.
    assert.equal(executions.get("model.form") ?? 0, 0);
    assert.equal(executions.get("model.assembly") ?? 0, 0);
    assert.equal(executions.get("model.product") ?? 0, 0);
    assert.equal(services.get("model.lines") ?? 0, 0);

    // Appearance-only edit (color change) reuses cached `model.form` builds.
    harness.resetCounts();
    harness.set(
      widgetModel({
        parts: [
          {
            id: "shape",
            color: "#222222",
            shape: { type: "box", width: { dimension: "width" }, height: 1, depth: 1 },
          },
        ],
      }),
    );
    const afterColor = view.product("widget", { type: "dimensions" });
    assert.equal(afterColor.success, true);
    assert.deepEqual(afterColor.value, { width: 1 });
    const repainted = view.compile("widget");
    assert.ok(repainted.success);
    assert.equal(repainted.value.model.materials[0]!.baseColor.hex, "#222222");
    assert.equal(compiled.value.model.materials[0]!.baseColor.hex, "#111111");
    assert.equal(executions.get("model.form") ?? 0, 0);

    // Dimension edit invalidates and recomputes both draw and form.
    harness.resetCounts();
    harness.set(
      widgetModel({
        draw: { family: "widget", units: { width: "m" }, fixed: { width: 2 } },
      }),
    );
    const afterResize = view.product("widget", { type: "dimensions" });
    assert.equal(afterResize.success, true);
    assert.deepEqual(afterResize.value, { width: 2 });
    assert.equal(executions.get("model.draw"), 1);
    assert.equal(executions.get("model.form"), 1);
  });

  test("gives every use of one form and every publication the same drawing, which nobody can change", () => {
    const form = { type: "bevel", width: { dimension: "width" }, height: 1, depth: 1, inset: 0.1 } as const;
    const harness = createCachedModelHarness();
    harness.set(widgetModel({
      parts: ["left", "right"].map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
      drawings: ["left", "right"].map((part) => ({ part, form })),
    }));
    const read = () => {
      const compiled = harness.view.compile("widget");
      assert.ok(compiled.success);
      return compiled.value.model.parts.map(({ geometry }) => {
        assert.ok(geometry.type === "mesh");
        return geometry.mesh.positions;
      });
    };
    const [left, ...others] = [...read(), ...read()];
    assert.equal(others.length, 3);
    for (const other of others) assert.equal(other, left);
    assert.throws(() => left!.fill(0), TypeError);
  });

  test("shared sweep drawings report duplicate spine points at each mounted form", () => {
    const harness = createCachedModelHarness();
    const start = { x: 0, y: 0, z: 0 };
    const section = { type: "polygon" as const, points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }] };
    const form = {
      type: "sweep" as const,
      sweep: {
        spine: { normal: { x: 1, y: 0, z: 0 }, points: [start, start, { x: 0, y: 0, z: 2 }] },
        stations: [{ at: 0.1, section }, { at: 0.3, section }, { at: 0.9, section }],
      },
    };
    harness.set(widgetModel({
      parts: ["left", "right"].map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
      drawings: ["left", "right"].map((part) => ({ part, form })),
    }));
    const result = harness.view.compile("widget");
    assert.ok(result.success);
    assert.equal(harness.services.get("model.surface"), 1);
    assert.deepEqual(result.warnings?.filter((item) => item.producer === "model.drawing").map((item) => {
      const relative = item as unknown as IAutoMovieCompilerRegistry.IRelative<string>;
      return [relative.segments, relative.via?.[0]?.segments];
    }),
      [0, 1].map((i) => [["sweep", "spine", "points", 1], ["drawings", i, "form"]]));
  });

  test("builds equal but separately stated surfaces once and changes only the edited one", () => {
    const harness = createCachedModelHarness();
    const draw = (right: number) => {
      harness.resetCounts();
      harness.set(widgetModel({
        parts: ["left", "right"].map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
        drawings: ["left", "right"].map((part) => ({
          part, form: { type: "bevel", width: part === "left" ? 1 : right, height: 1, depth: 1, inset: 0.1 },
        })),
      }));
      const result = harness.view.compile("widget");
      assert.ok(result.success);
      return result.value.model.parts.map(({ geometry }) => {
        assert.ok(geometry.type === "mesh");
        return Math.max(...geometry.mesh.positions.filter((_, i) => i % 3 === 0));
      });
    };
    assert.deepEqual(draw(1), [0.5, 0.5]);
    assert.equal(harness.services.get("model.surface"), 1);
    assert.deepEqual(draw(2), [0.5, 1]);
    assert.equal(harness.services.get("model.surface"), 1);
    assert.deepEqual(draw(1), [0.5, 0.5]);
    assert.equal(harness.services.get("model.surface") ?? 0, 0);
  });

  test("names the content of a model when its key is first read, once for each publication", () => {
    let reads = 0;
    const harness = createCachedModelHarness(() => { reads++; });
    harness.set(widgetModel());
    const first = harness.view.compile("widget");
    const again = harness.view.compile("widget");
    assert.ok(first.success && again.success);
    assert.equal(reads, 0);
    const { key } = first.value;
    assert.equal(reads, 1);
    assert.equal(first.value.key, key);
    assert.equal(again.value.key, key);
    assert.equal(reads, 1);
  });

  test("placing a publication repeatedly reads its key but names the drawing only once", () => {
    for (const count of [1, 10, 20, 40]) {
      for (const distinct of count === 1 ? [1] : [1, count]) {
        let reads = 0;
        let keys = 0;
        const { set, view } = createCachedModelHarness(() => { ++reads; });

        function box(index: number, width: number): IEnvironmentInput.IModel {
          const id = `box${index}`;
          set(widgetModel({ id, draw: { family: "widget", units: { width: "m" }, fixed: { width } } }));
          const result = view.compile(id);
          assert.ok(result.success);
          const given = result.value;
          const scene = view.product(given, { type: "scene" });
          const fixed = view.product(given, { type: "fixedParts" });
          const solids = view.product(given, { type: "solids" });
          assert.ok(scene.success && fixed.success && solids.success);
          return {
            publication: {
              model: given.model,
              get key(): string {
                ++keys;
                return given.key;
              },
            },
            scene: scene.value,
            fixed: fixed.value,
            joints: [],
            laws: [],
            solids: solids.value,
          };
        }

        const boxes = Array.from({ length: distinct }, (_, i) => box(i, 1 + i / 100));
        function place(expectedReads: number) {
          const models: IEnvironmentInput["models"] = { next: new Map() };
          const entries = Array.from({ length: count }, (_, i) => {
            const model = boxes[i % distinct]!;
            const id = `place${i}`;
            const ref = { type: "reference", target: "model", id: model.publication.model.id } as const;
            pathNode(models, placedModelPath(id, ref)).value = model;
            return {
              type: "place", id, place: { offset: { x: i * 3, y: 0, z: 0 } },
              content: { type: "object", model: ref },
            } as const;
          });
          const input: IEnvironmentInput = { source: { type: "environment", id: "yard", entries }, scope: [], models };
          // Product reads above also visit the scene. Only count it while naming the input and layout.
          reads = 0;
          keys = 0;
          const request = digestTestContent(environmentKey(input));
          assert.deepEqual([keys, reads], [count, expectedReads]);
          let digests = 0;
          const state = environmentLayout(input, (value) => {
            ++digests;
            return digestTestContent(value);
          }, (fault) => assert.fail(fault.message));
          assert.equal(state.layout.placements.length, count);
          assert.deepEqual([keys, reads, digests], [2 * count, expectedReads, 2]);
          return { request, layout: state.layout.key, world: state.worldKey };
        }

        const first = place(distinct);
        assert.deepEqual(place(0), first);
        const original = boxes[0]!;
        boxes[0] = box(0, 2);
        const edited = place(1);
        assert.notEqual(edited.request, first.request);
        assert.notEqual(edited.layout, first.layout);
        assert.deepEqual(place(0), edited);
        boxes[0] = original;
        assert.deepEqual(place(0), first);
      }
    }
  });

  test("a signed zero in the draw survives edits, reuse and publication", () => {
    const harness = createCachedModelHarness();
    const set = (offset: number) => {
      harness.set(widgetModel({
        draw: { family: "widget", units: { width: "m", offset: "m" }, fixed: { width: 1, offset } },
      }));
      const result = harness.view.compile("widget");
      assert.ok(result.success);
      assert.ok(Object.is(result.value.model.dimensions.offset, offset));
      return result.value;
    };
    const first = set(-0);
    harness.resetCounts();
    const next = set(0);
    assert.equal(harness.executions.get("model.draw"), 1);
    assert.notEqual(first.key, next.key);
    assert.ok(Object.is(first.model.dimensions.offset, -0));
    harness.resetCounts();
    assert.equal(set(-0).key, first.key);
    assert.equal(harness.executions.get("model.draw") ?? 0, 0);
  });

  test("separates a common finish on tubes of equal extent but different bores", () => {
    const harness = createCachedModelHarness();
    const draw = (inner: number) => {
      const parts = ["left", "right"].map((id) => ({
        id, shape: {
          type: "tube" as const,
          stations: [0, 0.1].map((y) => ({ y, outer: 0.04, inner: id === "left" ? 0.035 : inner })),
        },
      }));
      harness.resetCounts();
      harness.set(widgetModel({
        parts,
        drawings: parts.map(({ id }) => ({ part: id, form: {
          type: "finish", bodies: [{ form: {
            type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
          } }],
        } })),
      }));
      const result = harness.view.compile("widget");
      assert.ok(result.success);
      const { materials, parts: visible } = result.value.model;
      for (const part of parts) {
        const shown = visible.filter(({ name, material }) => name === part.id
          && materials.find(({ id }) => id === material)!.opacity !== 0);
        assert.equal(shown.length, 1);
        const { geometry } = shown[0]!;
        assert.ok(geometry.type === "mesh");
        const { positions } = geometry.mesh;
        const shift = shown[0]!.transform!.translation;
        let least = Infinity;
        for (let i = 0; i < positions.length; i += 3)
          least = Math.min(least, Math.hypot(positions[i]! + shift.x, positions[i + 2]! + shift.z));
        assert.ok(Math.abs(least - part.shape.stations[0]!.inner) < 1e-9);
      }
      return harness.services.get("model.surface") ?? 0;
    };
    assert.equal(draw(0.035), 1);
    assert.equal(draw(0.026), 1);
    assert.equal(draw(0.035), 0);
  });

  test("a copy of a compiled model is no publication, whatever key it states", () => {
    const harness = createCachedModelHarness();
    harness.set(widgetModel());
    const first = harness.view.compile("widget");
    const copied = harness.view.product({ ...first.value! }, { type: "restExtent" });
    assert.ok(!copied.success);
    assert.deepEqual(copied.errors.map(({ producer, kind }) => [producer, kind]), [["model.publication", "reference"]]);
  });

  test("a descriptor copy cannot impersonate a retained model publication", () => {
    const harness = createCachedModelHarness();
    harness.set(widgetModel());
    const first = harness.view.compile("widget");
    assert.ok(first.success);
    const clone = Object.create(Object.getPrototypeOf(first.value), Object.getOwnPropertyDescriptors(first.value));
    const ask = (source: typeof first.value) => harness.view.product(source, { type: "dimensions" });
    assert.deepEqual(ask(first.value).value, { width: 1 });
    const copy = ask(clone);
    assert.ok(!copy.success);
    assert.deepEqual(copy.errors.map(({ producer, kind }) => [producer, kind]), [["model.publication", "reference"]]);
    const other = createCachedModelHarness();
    assert.equal(other.view.product(first.value, { type: "dimensions" }).success, false);
    assert.deepEqual(ask(first.value).value, { width: 1 });
  });

  test("an edit of color, mass or place builds no form, and each answer and its findings equal a fresh session", () => {
    const stand = { color: "#111111", mass: 2, x: 1 };
    const declared = ({ color, mass, x }: typeof stand): IAutoMovieModelDeclaration => widgetModel({
      physics: { mass, material: "steel" },
      parts: [
        { id: "post", color, shape: { type: "box", width: 1, height: 1, depth: 1 } },
        // Its malformed color is told in every answer.
        { id: "knob", color: "invalid", shape: { type: "sphere", radius: 0.25 } },
      ],
      connections: [
        { parent: { part: null }, child: { part: "post" } },
        { parent: { part: null, offset: { x } }, child: { part: "knob" } },
      ],
    });
    const read = (harness: ReturnType<typeof createCachedModelHarness>, source: typeof stand) => {
      harness.resetCounts();
      harness.set(declared(source));
      const answer = harness.view.compile("widget");
      assert.ok(answer.value);
      return {
        answer: { model: answer.value.model, errors: answer.success ? [] : answer.errors, warnings: answer.warnings },
        forms: harness.executions.get("model.form") ?? 0,
        assemblies: harness.executions.get("model.assembly") ?? 0,
      };
    };
    const harness = createCachedModelHarness();
    const first = read(harness, stand);
    assert.equal(first.forms, 2);
    assert.ok(first.answer.errors.some(({ segments, value }) => segments.at(-1) === "color" && value === "invalid"));
    for (const edit of [{ color: "#224466" }, { mass: 5 }, { x: 3 }]) {
      const source = { ...stand, ...edit };
      const edited = read(harness, source);
      const fresh = read(createCachedModelHarness(), source);
      assert.deepEqual([edited.forms, edited.assemblies], [0, 1]);
      // A session that keeps nothing builds both shapes again.
      assert.deepEqual([fresh.forms, fresh.assemblies], [2, 1]);
      assert.deepEqual(edited.answer, fresh.answer);
      assert.notDeepEqual(edited.answer, first.answer);
      const undone = read(harness, stand);
      assert.deepEqual([undone.forms, undone.assemblies], [0, 0]);
      assert.deepEqual(undone.answer, first.answer);
    }
  });

  test("two sessions keep their own providers for one kind, through repeated and alternate requests", () => {
    const session = (name: string) => {
      const heard: string[] = [];
      const harness = createCachedModelHarness(undefined, [{
        products: { human: ["scene"] },
        install(_registry, host) {
          heard.push(`install ${name}`);
          return (request) => ({
            product: (() => {
              heard.push(`ask ${name}`);
              const { parts, materials } = createModel();
              return request.run({}, (context) => host!.assemble(context, { id: "figure", name, parts, materials }));
            }) as IAutoMovieCompilerModel["product"],
          });
        },
      }]);
      return { harness, heard, name };
    };
    const [one, other] = [session("one"), session("other")];
    assert.deepEqual([one.heard, other.heard], [[], []]);
    const source = { target: "human" as const, id: "figure" };
    for (const { harness, name } of [one, other, one, other]) {
      const scene = harness.view.product(source, { type: "scene" });
      assert.ok(scene.success);
      assert.equal(scene.value.name, name);
    }
    for (const { harness, heard, name } of [one, other]) {
      assert.deepEqual(heard, [`install ${name}`, `ask ${name}`, `ask ${name}`]);
      assert.equal(harness.executions.get("model.assembly"), 1);
    }
    const kept = one.harness.view.compile(source);
    assert.ok(kept.success);
    assert.equal(other.harness.view.product(kept.value, { type: "restExtent" }).success, false);
    assert.equal(one.harness.view.product(kept.value, { type: "restExtent" }).success, true);
  });

  test("shares model.form cache across drawn and physical non-mesh shapes and across sweeps", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const postShape = {
      type: "extrusion" as const,
      outer: [
        { x: -0.05, y: 0 },
        { x: 0.05, y: 0 },
        { x: 0.05, y: 1 },
        { x: -0.05, y: 1 },
      ],
      holes: [
        [
          { x: -0.01, y: 0.2 },
          { x: 0.01, y: 0.2 },
          { x: 0.01, y: 0.3 },
          { x: -0.01, y: 0.3 },
        ],
        [
          { x: -0.01, y: 0.6 },
          { x: 0.01, y: 0.6 },
          { x: 0.01, y: 0.7 },
          { x: -0.01, y: 0.7 },
        ],
      ],
      depth: 0.05,
    };
    const rack = (pinY: number): IAutoMovieModelDeclaration => ({
      type: "model",
      id: "rack",
      name: "Rack",
      draw: { family: "rack", units: { pinY: "m" }, fixed: { pinY } },
      physics: { mass: 20, material: "steel" },
      parts: [
        { id: "upright-left", color: "#333333", shape: postShape },
        { id: "upright-right", color: "#333333", drawn: true, shape: postShape },
        { id: "pin", color: "#999999", shape: { type: "box", width: 0.1, height: 0.02, depth: 0.02 } },
      ],
      connections: [
        { parent: { part: null, offset: { x: -0.5 } }, child: { part: "upright-left" } },
        { parent: { part: null, offset: { x: 0.5 } }, child: { part: "upright-right" } },
        { parent: { part: null, offset: { y: { dimension: "pinY" } } }, child: { part: "pin" } },
      ],
    });

    harness.set(rack(0.25));
    const first = view.compile("rack");
    assert.equal(first.success, true);
    // Both uprights (physical + drawn) share one model.form execution; pin is the second.
    assert.equal(executions.get("model.form"), 2);

    const keys: Set<string> = new Set([first.value.key]);
    for (const pinY of [0.35, 0.45, 0.55, 0.65]) {
      harness.resetCounts();
      harness.set(rack(pinY));
      const next = view.compile("rack");
      assert.equal(next.success, true);
      // Every sweep hit reuses both the holed extrusion and box forms without recomputation.
      assert.equal(executions.get("model.form") ?? 0, 0);
      keys.add(next.value.key);
    }
    assert.equal(keys.size, 5);
  });

  test("preserves distinct physical-vs-drawn model.form execution for physical-sensitive sheet shapes", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const sheetShape = {
      type: "sheet" as const,
      outline: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
    };
    harness.set({
      type: "model",
      id: "sheets",
      name: "Sheets",
      draw: { family: "sheets", units: {} },
      physics: { mass: 1, material: "fabric" },
      parts: [
        { id: "drawnSheet", drawn: true, shape: sheetShape },
        { id: "physicalSheet", shape: sheetShape },
      ],
    });
    const compiled = view.compile("sheets");
    assert.equal(executions.get("model.form"), 2);
    // Physical sheet has zero volume, so declared aggregate mass fails in model.mass.
    assert.equal(compiled.success, false);
    assert.ok(
      compiled.errors.some(
        (e) => e.producer === "model.mass" && e.segments[0] === "physics",
      ),
    );
  });

  test("keeps separate model.form executions and ordered findings for drawn vs physical mesh and nested pattern", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const openMesh = {
      type: "mesh" as const,
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: null,
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
      },
    };
    const nestedPattern = {
      type: "pattern" as const,
      element: openMesh,
      rule: {
        type: "lattice" as const,
        step: { x: 0.5, y: 0, z: 0 },
        row: { x: 0, y: 0.5, z: 0 },
        fill: {
          edge: "whole" as const,
          outline: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ],
        },
      },
    };
    harness.set({
      type: "model",
      id: "meshAndPattern",
      name: "MeshAndPattern",
      draw: { family: "meshAndPattern", units: {} },
      physics: { mass: 1, material: "steel" },
      parts: [
        { id: "drawnMesh", drawn: true, shape: openMesh },
        { id: "physicalMesh", shape: openMesh },
        { id: "drawnPattern", drawn: true, shape: nestedPattern },
        { id: "physicalPattern", shape: nestedPattern },
      ],
    });
    const compiled = view.compile("meshAndPattern");
    assert.equal(compiled.success, false);
    // 2 distinct model.form executions for mesh (drawn vs physical) + 2 for pattern (drawn vs physical).
    assert.equal(executions.get("model.form"), 4);
    const formErrors = compiled.errors.filter((e) => e.producer === "model.form");
    assert.equal(formErrors.length, 2);
    assert.deepEqual(
      formErrors.map((e) => {
        const relative = e as unknown as IAutoMovieCompilerRegistry.IRelative<string>;
        return [
          relative.segments,
          (relative.via ?? []).map((hop) => hop.segments),
        ];
      }),
      [
        [["mesh"], [["parts", 1, "shape"]]],
        [["mesh"], [["parts", 3, "shape"], ["element"]]],
      ],
    );
  });

  test("indexes carrier bones once across attachment and all cleared solids", () => {
    const boneCount: number = 40;
    const solidCount: number = 25;
    let boneNameReads: number = 0;
    const bones = Array.from({ length: boneCount }, (_, i) => {
      const ownName: string = `bone_${i}`;
      return {
        get bone(): string {
          ++boneNameReads;
          return ownName;
        },
        parent: i === 0 ? null : `bone_${i - 1}`,
        rest: {
          translation: { x: 0, y: 0.1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      };
    });
    const leafSolids = Array.from({ length: solidCount }, (_, k) => ({
      kind: "box" as const,
      id: `s_${k}`,
      material: "wood",
      halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    }));
    const harness = createCachedModelHarness(undefined, [
      {
        products: { human: [] },
        install: () => () => ({
          product: () => {
            throw new Error("unused");
          },
          carry: () => ({
            success: true as const,
            value: {
              measured: {},
              bones,
              site: null,
              solids: { [`bone_${boneCount - 1}`]: leafSolids },
              unknown: false,
            },
          }),
        }),
      },
    ]);
    harness.set(widgetModel({
      id: "mounted",
      parts: [{ id: "body", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      attachment: {
        wearer: { type: "reference", target: "human", id: "wearer" },
        id: `bone_${boneCount - 1}`,
        target: "joint",
        frame: identity(),
        clear: { parts: [`bone_${boneCount - 1}`], toward: { x: 0, y: 1, z: 0 }, gap: 0.01 },
      },
    }));
    const compiled = harness.view.compile("mounted");
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    // Old installModel called mountFrame once per solid, rebuilding the 40-bone map 27 times (~1,080 reads);
    // preparing the bone frame index once reads each bone name once (<= 80 reads).
    assert.ok(boneNameReads <= 80, `expected <= 80 bone name reads, got ${boneNameReads}`);
  });

  test("injects host.assemble into providers via model.assembly with rig and bone preservation and measured reuse", () => {
    const unitMesh: IAutoMovieMesh = {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 2]),
      skin: {
        joints: ["root", "tip"],
        boneIndices: new Uint16Array([0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0]),
        weights: new Float32Array([0.75, 0.25, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]),
      },
      targets: [
        {
          name: "flex",
          positions: new Float32Array([0, 0.1, 0, 0, 0.1, 0, 0, 0.1, 0]),
          normals: null,
        },
      ],
    };
    const rig: IAutoMovieSkinRig = {
      root: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      rig: {
        type: "rig",
        id: "armature",
        links: [
          { id: "root", mass: null, solids: [] },
          { id: "tip", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "hinge",
            parent: "root",
            child: "tip",
            frame: { position: { x: 0, y: 0.25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: { type: "axes", axes: [] },
          },
        ],
        channels: [{ id: "flex", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      },
    };
    const material = {
      id: "matte",
      name: "matte",
      baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#808080"),
      metallic: 0,
      roughness: 0.8,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    };
    let currentAssembly: IAutoMovieCompilerModelProvider.IAssembly = {
      id: "rigged-gen",
      name: "Rigged Gen",
      materials: [material],
      rig,
      parts: [
        {
          id: "shell",
          name: "shell",
          geometry: { type: "mesh", mesh: unitMesh },
          material: "matte",
          attachedBone: null,
          transform: null,
        },
        {
          id: "cap",
          name: "cap",
          geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
          material: "matte",
          attachedBone: "tip",
          transform: {
            translation: { x: 0, y: 0.05, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
      outputs: [{ channel: "flex", factor: 1, to: { type: "scale", part: "cap", axis: "z" } }],
      fits: [{ parts: ["shell", "cap"], depth: 0.01 }],
    };
    let receivedHost: IAutoMovieCompilerModelProvider.IHost | undefined;
    const harness = createCachedModelHarness(undefined, [
      {
        products: { human: ["scene"] },
        install(_registry, host) {
          receivedHost = host;
          return (request) => ({
            product: ((_source: unknown, demand: { type: string }) => {
              if (demand.type !== "scene") throw new Error(`unexpected ${demand.type}`);
              return request.run({}, (context) => {
                if (!host) throw new Error("Missing injected provider host");
                return host.assemble(context, currentAssembly);
              });
            }) as IAutoMovieCompilerModel["product"],
          });
        },
      },
    ]);
    const source = { target: "human" as const, id: "rigged-gen" };
    const first = harness.view.product(source, { type: "scene" });
    assert.ok(receivedHost?.assemble, "provider must receive host.assemble");
    assert.ok(first.success);
    assert.equal(harness.executions.get("model.assembly"), 1);
    assert.equal(harness.executions.get("model.supplied") ?? 0, 0);
    assert.equal(first.value.rig?.rig.links.length, 2);
    assert.equal(first.value.parts[1]!.attachedBone, "tip");
    assert.deepEqual(first.value.parts[1]!.transform?.translation, { x: 0, y: 0.05, z: 0 });
    assert.equal(first.value.parts[0]!.geometry.type, "mesh");
    assert.deepEqual(Array.from(first.value.parts[0]!.geometry.mesh.skin!.weights), Array.from(unitMesh.skin!.weights));
    assert.equal(first.value.outputs?.length, 1);
    assert.equal(first.value.fits?.length, 1);

    // Warm repeat with unchanged assembly reuses model.assembly with zero extra executions.
    const repeat = harness.view.product(source, { type: "scene" });
    assert.ok(repeat.success);
    assert.equal(harness.executions.get("model.assembly"), 1);

    // Compile consumes provider scene without running model.assembly a second time.
    const compiled = harness.view.compile(source);
    assert.ok(compiled.success);
    assert.equal(harness.executions.get("model.assembly"), 1);
    assert.equal(compiled.value.model.parts[1]!.attachedBone, "tip");

    // Edit invalidates and recomputes once; undo restores reuse (zero new assembly).
    const original = currentAssembly;
    currentAssembly = { ...original, name: "Rigged Gen Edited" };
    const edited = harness.view.product(source, { type: "scene" });
    assert.ok(edited.success);
    assert.equal(edited.value.name, "Rigged Gen Edited");
    assert.equal(harness.executions.get("model.assembly"), 2);
    currentAssembly = original;
    const undone = harness.view.product(source, { type: "scene" });
    assert.ok(undone.success);
    assert.equal(undone.value.name, "Rigged Gen");
    assert.equal(harness.executions.get("model.assembly"), 2);

    // Malformed partial assembly via host.assemble preserves usable parts + findings; empty assembly yields null.
    currentAssembly = {
      ...original,
      parts: [
        original.parts[0]!,
        { ...original.parts[1]!, attachedBone: "missing_bone", material: "missing_mat" },
      ],
    };
    const partial = harness.view.product(source, { type: "scene" });
    assert.equal(partial.success, false);
    assert.ok(partial.value !== null);
    assert.equal(partial.value.parts.length, 2);
    assert.equal(partial.value.parts[1]!.attachedBone, null);
    assert.equal(partial.value.parts[1]!.material, null);
    assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "parts.1.material"));
    assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "parts.1.attachedBone"));

    currentAssembly = { ...original, parts: [] };
    const impossible = harness.view.product(source, { type: "scene" });
    assert.equal(impossible.success, false);
    assert.equal(impossible.value, null);
    assert.ok(impossible.errors.some((e) => e.segments.join(".") === "parts"));
  });

  test("provider checkForm and derived products dispatch only required tables while preserving findings (#8553)", () => {
    const offeredTables: readonly (keyof IModelTables)[] = MODEL_TABLES.filter(
      (name) => name !== "convexCells",
    );
    assert.equal(offeredTables.length, 22);
    const dispatches = new Map<string, number>();
    let totalDispatches: number = 0;
    let width: number = 1;
    let sceneMode: "ok" | "warn" | "null" = "ok";

    const makeScene = (): IAutoMovieModel => ({
      id: "crate",
      name: "Crate",
      origin: "generated",
      parts: [
        {
          id: "body",
          name: "body",
          material: "mat",
          attachedBone: null,
          geometry: { type: "primitive", shape: { type: "box", width, height: 2, depth: 3 } },
          transform: identity(),
        },
      ],
      materials: [
        {
          id: "mat",
          name: "mat",
          baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: "#808080" },
          baseColorTexture: null,
          emissive: null,
          metallic: 0,
          roughness: 0.8,
          opacity: 1,
        },
      ],
      images: [],
      body: null,
      affordances: [],
      asset: null,
    });

    const tableDefaults: Record<keyof IModelTables, unknown> = {
      features: [],
      joints: [
        {
          id: "lid",
          kind: "hinge",
          parent: null,
          parts: ["body"],
          rest: identity(),
          axes: [
            {
              direction: { x: 0, y: 1, z: 0 },
              home: 0,
              range: [0, 90],
              unit: "degrees",
            },
          ],
        },
      ],
      solids: {},
      forms: [],
      contacts: [],
      sites: [],
      affordances: [],
      convexCells: new Map(),
      masses: {},
      moments: {},
      unweighed: [],
      properties: null,
      dimensions: {},
      statedRig: null,
      substances: {},
      frictions: {},
      yields: {},
      fractures: [],
      lines: [],
      beams: {},
      drag: null,
      outcome: null,
      restitution: null,
    };

    const partProvider: IAutoMovieCompilerModelProvider = {
      products: {
        "part-model": ["scene", ...offeredTables],
      },
      install() {
        return () => ({
          product: ((_source: unknown, demand: { readonly type: string }) => {
            ++totalDispatches;
            dispatches.set(demand.type, (dispatches.get(demand.type) ?? 0) + 1);
            if (demand.type === "scene") {
              if (sceneMode === "null") {
                return {
                  success: false,
                  value: null,
                  errors: [
                    {
                      domain: "compiler",
                      producer: "partModel.appearance",
                      kind: "range",
                      path: "",
                      segments: ["parts"],
                      sources: [],
                      iterations: [],
                      severity: "error",
                      value: null,
                      expected: "valid part",
                      reason: "Unbuildable part scene.",
                      fix: "Fix part.",
                    },
                  ],
                };
              }
              const scene = makeScene();
              if (sceneMode === "warn") {
                return {
                  success: true,
                  value: scene,
                  warnings: [
                    {
                      domain: "compiler",
                      producer: "partModel.appearance",
                      kind: "range",
                      path: "",
                      segments: ["parts", 0],
                      sources: [],
                      iterations: [],
                      severity: "warning",
                      value: null,
                      expected: "valid part",
                      reason: "Scene appearance warning.",
                      fix: "Inspect appearance.",
                    },
                  ],
                };
              }
              return { success: true, value: scene };
            }
            if (demand.type === "properties") {
              return {
                success: true,
                value: null,
                warnings: [
                  {
                    domain: "compiler",
                    producer: "partModel.mass",
                    kind: "range",
                    path: "",
                    segments: ["physics"],
                    sources: [],
                    iterations: [],
                    severity: "warning",
                    value: null,
                    expected: "positive mass",
                    reason: "Properties table warning.",
                    fix: "Add mass.",
                  },
                ],
              };
            }
            return {
              success: true,
              value: tableDefaults[demand.type as keyof IModelTables] ?? null,
            };
          }) as unknown as IAutoMovieCompilerModelProvider.IView["product"],
        });
      },
    };

    const harness = createCachedModelHarness(undefined, [partProvider]);
    const source = { type: "reference" as const, target: "part-model" as const, id: "crate" };
    const resetDispatches = (): void => {
      dispatches.clear();
      totalDispatches = 0;
    };

    // Cold checkForm dispatches only scene (1 dispatch, 0 of the 22 MODEL_TABLES).
    const widthExpectation = (min: number, max: number): IAutoMovieFormExpectation => ({
      size: { x: { min, max } },
      matches: ["box", "hull"],
    });
    const coldCheck = harness.view.checkForm(source, widthExpectation(0.9, 1.1));
    assert.ok(coldCheck.success);
    assert.deepEqual(coldCheck.value, { findings: [], loose: [] });
    assert.equal(dispatches.get("scene"), 1);
    assert.equal(totalDispatches, 1);

    // Warm repeat checkForm hits model.formCheck cache and still dispatches 0 tables.
    resetDispatches();
    const warmCheck = harness.view.checkForm(source, widthExpectation(0.9, 1.1));
    assert.ok(warmCheck.success);
    assert.deepEqual(warmCheck.value, { findings: [], loose: [] });
    assert.equal(dispatches.get("scene"), 1);
    assert.equal(totalDispatches, 1);
    assert.equal(harness.executions.get("model.formCheck"), 1);

    // Derived product not directly offered by provider loads only scene + needed tables (joints, statedRig).
    resetDispatches();
    const driven = harness.view.product(source, { type: "drivenParts" });
    assert.ok(driven.success);
    assert.equal(dispatches.get("scene"), 1);
    assert.equal(dispatches.get("joints"), 1);
    assert.equal(dispatches.get("statedRig"), 1);
    assert.equal(totalDispatches, 3);

    // Full compile still loads scene + all 22 offered MODEL_TABLES and preserves properties table warning.
    resetDispatches();
    const compiled = harness.view.compile(source);
    assert.ok(compiled.success);
    assert.equal(dispatches.get("scene"), 1);
    assert.equal(totalDispatches, 23);
    assert.ok(compiled.warnings?.some((w) => w.reason === "Properties table warning."));

    // Scene warning and refusal propagate cleanly on checkForm with 0 unrelated table dispatches.
    sceneMode = "warn";
    resetDispatches();
    const warned = harness.view.checkForm(source, widthExpectation(0.9, 1.1));
    assert.ok(warned.success);
    assert.equal(totalDispatches, 1);
    assert.ok(warned.warnings?.some((w) => w.reason === "Scene appearance warning."));

    sceneMode = "null";
    resetDispatches();
    const refused = harness.view.checkForm(source, widthExpectation(0.9, 1.1));
    assert.equal(refused.success, false);
    assert.equal(refused.value, null);
    assert.equal(totalDispatches, 1);
    assert.ok(refused.errors.some((e) => e.reason === "Unbuildable part scene."));

    // Edit & undo on scene dimensions update checkForm cleanly without unrelated tables.
    sceneMode = "ok";
    width = 2;
    resetDispatches();
    const edited = harness.view.checkForm(source, widthExpectation(1.9, 2.1));
    assert.ok(edited.success);
    assert.deepEqual(edited.value, { findings: [], loose: [] });
    assert.equal(totalDispatches, 1);
    width = 1;
    resetDispatches();
    const undone = harness.view.checkForm(source, widthExpectation(0.9, 1.1));
    assert.ok(undone.success);
    assert.deepEqual(undone.value, { findings: [], loose: [] });
    assert.equal(totalDispatches, 1);

    // Exhaustive parity: every DRAWN_PRODUCTS entry (MODEL_PRODUCTS + MODEL_CONTENTS)
    // has an explicit minimal table mapping and never falls through to full MODEL_TABLES.
    const expectedDrawn: string[] = [
      ...Object.keys(MODEL_PRODUCTS),
      ...Object.keys(MODEL_CONTENTS),
    ].sort();
    assert.deepEqual([...DRAWN_PRODUCTS].sort(), expectedDrawn);
    for (const productName of expectedDrawn) {
      const mapped = providerTablesForDemand(
        productName as keyof typeof MODEL_PRODUCTS,
      );
      assert.notEqual(
        mapped,
        MODEL_TABLES,
        `DRAWN_PRODUCTS key "${productName}" must have an explicit providerTablesForDemand mapping`,
      );
      if ((MODEL_TABLES as readonly string[]).includes(productName)) {
        assert.ok(
          (mapped as readonly string[]).includes(productName),
          `MODEL_TABLES key "${productName}" must request itself`,
        );
      }
    }
    // Unmapped external product names fall back safely to full MODEL_TABLES rather than NONE.
    assert.equal(
      providerTablesForDemand("rig"),
      MODEL_TABLES,
    );
  });

  test("joints product defers aggregate inertia while preserving exact properties, keys, and mass/entity faults (#8549)", () => {
    const steelBox = (width: number = 1): IAutoMovieModelDeclaration => ({
      type: "model",
      id: "box",
      name: "Box",
      draw: { family: "box", units: {} },
      physics: { mass: 1, material: "steel" },
      parts: [{ id: "shape", shape: { type: "box", width, height: 2, depth: 3 } }],
    });

    const assemblyRecords: IModelRecord[] = [];
    const baseHarness = createCachedModelHarness();
    const store = new Map<string, IAutoMovieModelDeclaration>([["box", steelBox(1)]]);
    const rawRegistry: IAutoMovieCompilerRegistry = {
      register(definition) {
        return (context, key) => {
          const result = definition.execute(context, key);
          if (definition.name === "model.assembly" && result && typeof result === "object" && "value" in result && result.value) {
            assemblyRecords.push(result.value as unknown as IModelRecord);
          }
          return result;
        };
      },
    };
    const context = {
      digest: digestTestContent,
      service: <Input, Output>(_name: string, run: (input: Input) => Output, input: Input): Output => run(input),
      member: (target: string, id: string) => {
        if (target !== "model") return undefined;
        const decl = store.get(id);
        if (!decl) return undefined;
        return {
          id,
          field: (name: string) =>
            Object.hasOwn(decl, name) ? { value: Reflect.get(decl, name) } : undefined,
        };
      },
    };
    const request = {
      run: (_site: unknown, ask: (ctx: unknown) => unknown) => ask(context),
    };
    const rawView = installModel(rawRegistry, [])(request as never);

    // Asking only for joints on a positive-mass steel box defers aggregate inertia tensor calculation.
    const jointsOnly = rawView.product("box", { type: "joints" });
    assert.ok(jointsOnly.success);
    assert.deepEqual(jointsOnly.value, []);
    assert.equal(assemblyRecords.length, 1);
    const assembled = assemblyRecords[0]!;
    assert.equal(assembled.model.properties?.mass, 1);
    assert.deepEqual(assembled.model.properties?.centerOfMass, { x: 0, y: 0, z: 0 });
    // Aggregate inertia must not have been computed eagerly inside model.assembly for joints.
    assert.equal(assembled.deferredProperties, true);
    assert.equal(assembled.model.properties?.inertia.xx, 0);
    assert.equal(assembled.model.properties?.inertia.yy, 0);
    assert.equal(assembled.model.properties?.inertia.zz, 0);

    // Direct independent work counter: nested child moment inertiaRotation is read eagerly
    // when deferProperties is false, and read 0 times when deferProperties is true until resolveModelProperties.
    const childIssues = new ModelIssues();
    const childRecord = assembleModel(
      {
        id: "child_box",
        name: "Child",
        family: "box",
        stands: false,
        dimensions: {},
        provenance: { models: {}, units: {}, bands: {}, figures: {} },
        parts: [{ id: "shape", shape: { type: "box", width: 1, height: 2, depth: 3 } }],
        connections: [],
        joints: [],
        sites: [],
        materials: [],
        images: [],
        fragments: [],
        lines: [],
        physics: { mass: 1, material: "steel" },
      },
      (shape, physical, index) =>
        childIssues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      childIssues,
    );
    const runNestedWithCounter = (deferProperties: boolean) => {
      let inertiaReads: number = 0;
      const baseMoment = childRecord.moments.shape!;
      const countedChild: IModelRecord = {
        ...childRecord,
        moments: {
          shape: {
            ...baseMoment,
            inertia: {
              get x() {
                ++inertiaReads;
                return baseMoment.inertia.x;
              },
              get y() {
                return baseMoment.inertia.y;
              },
              get z() {
                return baseMoment.inertia.z;
              },
            },
          },
        },
      };
      const parentIssues = new ModelIssues();
      const parentRecord = assembleModel(
        {
          id: "parent_box",
          name: "Parent",
          family: "box",
          stands: false,
          dimensions: {},
          provenance: { models: {}, units: {}, bands: {}, figures: {} },
          parts: [{ id: "sub", shape: { type: "assembly", model: { type: "reference", target: "model", id: "child_box" } } }],
          assemblies: { 0: countedChild },
          connections: [],
          joints: [],
          sites: [],
          materials: [],
          images: [],
          fragments: [],
          lines: [],
          physics: { mass: 1, material: "steel" },
          deferProperties,
        },
        (shape, physical, index) =>
          parentIssues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        parentIssues,
      );
      return { parentRecord, inertiaReads: () => inertiaReads };
    };
    const eagerCounter = runNestedWithCounter(false);
    assert.equal(eagerCounter.inertiaReads(), 1);
    assert.ok(Math.abs(eagerCounter.parentRecord.model.properties!.inertia.xx - 13 / 12) < 1e-12);
    const resolvedEager = resolveModelProperties(eagerCounter.parentRecord);
    assert.equal(eagerCounter.inertiaReads(), 1);
    assert.deepEqual(resolvedEager, eagerCounter.parentRecord.model.properties);

    const deferredCounter = runNestedWithCounter(true);
    // Only the finite-envelope guard inspected inertia (1 read); tensor assembly was deferred (inertia === 0).
    assert.equal(deferredCounter.inertiaReads(), 1);
    assert.equal(deferredCounter.parentRecord.model.properties!.inertia.xx, 0);
    const resolvedDeferred = resolveModelProperties({
      ...deferredCounter.parentRecord,
      deferredProperties: true,
    });
    // On-demand resolveModelProperties runs preparePhysicalInertiaTensor (+1 read) and matches eager bit-for-bit.
    assert.equal(deferredCounter.inertiaReads(), 2);
    assert.deepEqual(resolvedDeferred, eagerCounter.parentRecord.model.properties);

    // Asking for properties on the same model computes exact analytical 1x2x3 box inertia (1 kg).
    baseHarness.set(steelBox(1));
    const cachedJoints = baseHarness.view.product("box", { type: "joints" });
    assert.ok(cachedJoints.success);
    assert.equal(baseHarness.executions.get("model.assembly"), 1);
    const props = baseHarness.view.product("box", { type: "properties" });
    assert.ok(props.success && props.value !== null);
    assert.equal(baseHarness.executions.get("model.assembly"), 1);
    assert.equal(props.value.mass, 1);
    assert.deepEqual(props.value.centerOfMass, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(props.value.inertia.xx - 13 / 12) < 1e-12);
    assert.ok(Math.abs(props.value.inertia.yy - 5 / 6) < 1e-12);
    assert.ok(Math.abs(props.value.inertia.zz - 5 / 12) < 1e-12);
    assert.equal(props.value.inertia.xy, 0);
    assert.equal(props.value.inertia.xz, 0);
    assert.equal(props.value.inertia.yz, 0);

    // Repeat properties hits cache; compile exposes exact resolved properties and bit-identical modelKey.
    const propsRepeat = baseHarness.view.product("box", { type: "properties" });
    assert.deepEqual(propsRepeat, props);
    assert.equal(baseHarness.services.get("model.properties"), 1);

    const compiled = baseHarness.view.compile("box");
    assert.ok(compiled.success);
    assert.deepEqual(compiled.value.model.properties, props.value);
    // Mutating published centerOfMass and inertia BEFORE reading lazy key must not corrupt
    // publication.key, later product(pub, "properties") reads, or subsequent publications.
    const mutableProps = compiled.value.model.properties as {
      centerOfMass: { x: number; y: number; z: number };
      inertia: { xx: number; yy: number; zz: number; xy: number; xz: number; yz: number };
    };
    mutableProps.centerOfMass.x = 999;
    mutableProps.inertia.xx = 999;
    const eagerIssues = new ModelIssues();
    const eagerRecord = assembleModel(
      {
        id: "box",
        name: "Box",
        family: "box",
        stands: false,
        dimensions: {},
        provenance: { models: {}, units: {}, bands: {}, figures: {} },
        parts: [{ id: "shape", shape: { type: "box", width: 1, height: 2, depth: 3 } }],
        connections: [],
        joints: [],
        sites: [],
        materials: [],
        images: [],
        fragments: [],
        lines: [],
        physics: { mass: 1, material: "steel" },
      },
      (shape, physical, index) =>
        eagerIssues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      eagerIssues,
    );
    const freshHarness = createCachedModelHarness();
    freshHarness.set(steelBox(1));
    const freshCompiled = freshHarness.view.compile("box");
    assert.ok(freshCompiled.success);
    assert.equal(compiled.value.key, modelKey(eagerRecord));
    assert.equal(compiled.value.key, freshCompiled.value.key);
    const pubPropsAfterMutation = baseHarness.view.product(compiled.value, { type: "properties" });
    assert.ok(pubPropsAfterMutation.success);
    assert.deepEqual(pubPropsAfterMutation.value, props.value);
    const compiledAgain = baseHarness.view.compile("box");
    assert.ok(compiledAgain.success);
    assert.deepEqual(compiledAgain.value.model.properties, props.value);
    assert.equal(compiledAgain.value.key, freshCompiled.value.key);

    // Prepared reader repose resolves deferred inertia cleanly and detaches properties from cache.
    const reposeHarness = createCachedModelHarness();
    reposeHarness.set(steelBox(1));
    const preparedReader = reposeHarness.view.prepare("box", { tables: ["repose"], sites: [] });
    assert.ok(preparedReader.success);
    const reposed = preparedReader.value.read({ type: "repose", contacts: {}, transforms: {} });
    assert.ok(reposed.success && reposed.value.type === "repose");
    assert.deepEqual(reposed.value.model.properties, props.value);
    const reposedMutable = reposed.value.model.properties as {
      centerOfMass: { x: number; y: number; z: number };
      inertia: { xx: number; yy: number; zz: number; xy: number; xz: number; yz: number };
    };
    reposedMutable.centerOfMass.x = 777;
    reposedMutable.inertia.xx = 777;
    const reposedAgain = preparedReader.value.read({ type: "repose", contacts: {}, transforms: {} });
    assert.ok(reposedAgain.success && reposedAgain.value.type === "repose");
    assert.deepEqual(reposedAgain.value.model.properties, props.value);
    const compiledAfterRepose = reposeHarness.view.compile("box");
    assert.ok(compiledAfterRepose.success);
    assert.equal(compiledAfterRepose.value.key, freshCompiled.value.key);

    // Edit and undo update properties and restore cold key bit-for-bit.
    baseHarness.set(steelBox(2));
    const editedProps = baseHarness.view.product("box", { type: "properties" });
    assert.ok(editedProps.success && editedProps.value !== null);
    assert.ok(Math.abs(editedProps.value.inertia.yy - 13 / 12) < 1e-12);
    assert.ok(Math.abs(editedProps.value.inertia.zz - 2 / 3) < 1e-12);
    baseHarness.set(steelBox(1));
    const undoneCompiled = baseHarness.view.compile("box");
    assert.ok(undoneCompiled.success);
    assert.equal(undoneCompiled.value.key, compiled.value.key);
    assert.deepEqual(undoneCompiled.value.model.properties, props.value);

    // Zero-volume sheet control preserves warning and null properties.
    baseHarness.set({
      type: "model",
      id: "sheet_only",
      name: "Sheet",
      draw: { family: "box", units: {} },
      physics: { mass: 1, material: "steel" },
      parts: [
        {
          id: "skin",
          mass: 1,
          shape: {
            type: "sheet",
            outline: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
          },
        },
      ],
    });
    const sheetProps = baseHarness.view.product("sheet_only", { type: "properties" });
    assert.equal(sheetProps.success, false);
    assert.equal(sheetProps.value, null);
    assert.ok(sheetProps.warnings?.some((w) => w.reason.includes("encloses no volume")));

    // Missing nested assembly control preserves valid sibling mass/properties and reference error (modelFaults parity).
    baseHarness.set({
      ...steelBox(1),
      id: "broken",
      parts: [
        { id: "shape", shape: { type: "box", width: 1, height: 2, depth: 3 } },
        { id: "lost", shape: { type: "assembly", model: { type: "reference", target: "model", id: "nobody" } } },
      ],
    });
    const brokenExtent = baseHarness.view.product("broken", { type: "restExtent" });
    assert.equal(brokenExtent.success, false);
    assert.ok(brokenExtent.value !== null);
    assert.equal(brokenExtent.value.max.x - brokenExtent.value.min.x, 1);
    assert.equal(brokenExtent.value.max.y - brokenExtent.value.min.y, 2);
    assert.equal(brokenExtent.value.max.z - brokenExtent.value.min.z, 3);
    const brokenProps = baseHarness.view.product("broken", { type: "properties" });
    assert.equal(brokenProps.success, false);
    assert.deepEqual(brokenProps.value, props.value);

    // Extreme-coordinate overflow control fails certified finite envelope and reports Invalid mass tensor eagerly on joints.
    baseHarness.set({
      type: "model",
      id: "extreme",
      name: "Extreme",
      draw: { family: "box", units: {} },
      physics: { mass: 2, material: "steel" },
      parts: [
        { id: "left", shape: { type: "box", width: 1, height: 1, depth: 1 } },
        { id: "right", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      ],
      connections: [
        { parent: { part: null, offset: { x: -1e160, y: 0, z: 0 } }, child: { part: "left" } },
        { parent: { part: null, offset: { x: 1e160, y: 0, z: 0 } }, child: { part: "right" } },
      ],
    });
    const extremeJoints = baseHarness.view.product("extreme", { type: "joints" });
    assert.equal(extremeJoints.success, false);
    assert.ok(extremeJoints.errors.some((e) => e.reason.includes("Invalid mass tensor")));
  });

  test("Distinguish rounding from genuine violations on supplied and older model paths", () => {
    // 1. modelCavity: box 0.1 wide at x = 0.1 in a room 0.3 wide (0.1 + 0.05 = 0.15000000000000002)
    // fits at the decimal boundary, while a genuine excess is reported.
    const boxHarness = createCachedModelHarness();
    boxHarness.set({
      type: "model",
      id: "cavity-box",
      name: "Cavity Box",
      draw: { family: "box", units: {} },
      physics: { mass: 1, material: "steel" },
      parts: [{ id: "shell", shape: { type: "box", width: 0.3, height: 0.3, depth: 0.3 } }],
      sites: [
        {
          id: "bay",
          at: { part: "shell", offset: { x: 0, y: -0.15, z: 0 } },
          width: 0.3,
          height: 0.3,
          depth: 0.3,
        },
      ],
    });
    const preparedBox = boxHarness.view.prepare("cavity-box", { tables: ["cavity"], sites: ["bay"] });
    assert.ok(preparedBox.success, JSON.stringify(preparedBox));
    const exactFit = preparedBox.value.read({
      type: "cavity",
      id: "bay",
      state: {},
      transfer: null,
      load: {
        id: "block",
        pose: { position: { x: 0.1, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        shapes: [
          {
            kind: "box",
            id: "block",
            material: "steel",
            halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        ],
      },
    });
    assert.ok(exactFit.success, JSON.stringify(exactFit));
    assert.equal(exactFit.value.type, "cavity");
    assert.ok(exactFit.value.room.width >= 0);

    const overFit = preparedBox.value.read({
      type: "cavity",
      id: "bay",
      state: {},
      transfer: null,
      load: {
        id: "block",
        pose: { position: { x: 0.1 + 1e-4, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        shapes: [
          {
            kind: "box",
            id: "block",
            material: "steel",
            halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        ],
      },
    });
    assert.equal(overFit.success, false);
    assert.ok(overFit.errors.some((e) => e.reason.includes("exceeds the width")));

    // 2. modelImpact: 0.1 + 0.7 kg with momentum 0.8 and energy 0.4 succeeds despite 0.4000000000000001 rounding;
    // genuine excess energy still refuses.
    const piece = (m: number) => ({
      mass: m,
      centerOfMass: { x: 0, y: 0, z: 0 },
      inertia: { xx: 1, yy: 1, zz: 1, xy: 0, yz: 0, xz: 0 },
    });
    const exactHit = modelImpact([piece(0.1), piece(0.7)], {
      momentum: { x: 0.8, y: 0, z: 0 },
      energy: 0.4,
    });
    assert.ok(Math.abs(exactHit.velocity.x - 1) <= 1e-15);
    assert.throws(
      () => modelImpact([piece(0.1), piece(0.7)], { momentum: { x: 0.801, y: 0, z: 0 }, energy: 0.4 }),
      /Momentum exceeds available impact energy/,
    );

    // 3. modelSurfaceFrame: normal 1e-17 off +Y uses +X fallback instead of noisy cross product.
    const boxForm = modelForms({
      shape: { type: "box", width: 1, height: 1, depth: 1 },
      physical: true,
    });
    assert.ok(boxForm.success);
    const tiltedBox = {
      ...boxForm.value[0]!,
      frame: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 5e-18, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const surf = modelSurfaceFrame([tiltedBox], identity(), { x: 0, y: 2, z: 0 }, { x: 0, y: -1, z: 0 });
    // With +X fallback, facing(point, +Y, +X) maps local +Z to world +Z (not noisy +/-X from 1e-17 cross).
    const localZ = {
      x: 2 * (surf.rotation.x * surf.rotation.z + surf.rotation.w * surf.rotation.y),
      y: 2 * (surf.rotation.y * surf.rotation.z - surf.rotation.w * surf.rotation.x),
      z: 1 - 2 * (surf.rotation.x * surf.rotation.x + surf.rotation.y * surf.rotation.y),
    };
    assert.ok(Math.abs(Math.abs(localZ.z) - 1) < 1e-9, `noisy surface tangent: ${JSON.stringify(localZ)}`);

    // 4. modelMass: 0.3 - (0.1 + 0.2) rounding residual (-5.55e-17) does not report "No mass-bearing material".
    const massHarness = createCachedModelHarness();
    massHarness.set({
      type: "model",
      id: "mass-rounding",
      name: "Mass Rounding",
      draw: { family: "box", units: {} },
      physics: { mass: 0.3, material: "steel" },
      parts: [
        { id: "a", mass: 0.1, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        { id: "b", mass: 0.2, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        { id: "c", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
      ],
    });
    const massResult = massHarness.view.product("mass-rounding", { type: "properties" });
    assert.ok(massResult.success, JSON.stringify(massResult));

    massHarness.set({
      type: "model",
      id: "mass-over",
      name: "Mass Over",
      draw: { family: "box", units: {} },
      physics: { mass: 0.3, material: "steel" },
      parts: [
        { id: "a", mass: 0.1, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        { id: "b", mass: 0.25, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        { id: "c", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
      ],
    });
    const overMass = massHarness.view.product("mass-over", { type: "properties" });
    assert.equal(overMass.success, false);
    assert.ok(overMass.errors.some((e) => e.reason.includes("No mass-bearing material")));

    // 5. splitModel: a remainder containing only massless drawings does not throw.
    const splitHarness = createCachedModelHarness();
    splitHarness.set({
      type: "model",
      id: "massless-remainder",
      name: "Massless Remainder",
      draw: { family: "box", units: {} },
      physics: {
        mass: 1,
        material: "steel",
        outcome: { fracture: 0.1 },
      },
      fragments: [{ id: "body", parts: ["solid"] }],
      parts: [
        { id: "solid", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
        {
          id: "label",
          drawn: true,
          color: "#808080",
          roughness: 0.5,
          shape: {
            type: "sheet",
            outline: [{ x: 0, y: 0 }, { x: 0.05, y: 0 }, { x: 0.05, y: 0.05 }, { x: 0, y: 0.05 }],
          },
        },
      ],
    });
    const preparedSplit = splitHarness.view.prepare("massless-remainder", { tables: ["broken"], sites: [] });
    assert.ok(preparedSplit.success, JSON.stringify(preparedSplit));
    const broken = preparedSplit.value.read({
      type: "broken",
      state: {},
      hit: { momentum: { x: 0.2, y: 0, z: 0 }, energy: 0.5 },
    });
    assert.ok(broken.success, JSON.stringify(broken));
    assert.equal(broken.value.type, "broken");
    assert.ok(broken.value.split !== null);
    assert.equal(broken.value.split.remainder, null);
    assert.equal(broken.value.split.fragments.length, 1);

    // 6. posedPoint: centreOfMass distinguishes summation rounding (0.1 + 0.2 + 0.3 vs 0.6) from genuine missing mass.
    const parts = ["a", "b", "c"].map((id) => ({
      id,
      name: id,
      geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 0.1, height: 0.1, depth: 0.1 } },
      material: null,
      attachedBone: null,
      transform: identity(),
    }));
    const baseRecord = {
      joints: [{ id: "j", kind: "slider" as const, parent: null, rest: identity(), parts: ["a", "b", "c"], axes: [] }],
      moments: {
        a: { mass: 0.1, centerOfMass: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 } },
        b: { mass: 0.2, centerOfMass: { x: 1, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 } },
        c: { mass: 0.3, centerOfMass: { x: 2, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      model: {
        properties: { mass: 0.6, centerOfMass: { x: 0, y: 0, z: 0 }, inertia: { xx: 1, yy: 1, zz: 1, xy: 0, yz: 0, xz: 0 } },
        parts,
      },
    } as unknown as IModelRecord;
    const com = posedPoint(
      baseRecord,
      { parts, affordances: [] } as never,
      new Set(),
      { centreOfMass: true },
    );
    assert.ok(Math.abs(com.x - (0.2 + 0.6) / 0.6) < 1e-12);
    const missingRecord: IModelRecord = {
      ...baseRecord,
      moments: { a: baseRecord.moments.a!, b: baseRecord.moments.b! },
    };
    assert.throws(
      () => posedPoint(missingRecord, { parts, affordances: [] } as never, new Set(), { centreOfMass: true }),
      /Incomplete posed mass table/,
    );
  });

  test("AutoMovieGeometryModel.restExtent bounds extreme/rotated parts in one pass per vertex for N vs 2N parts and refuses empty", () => {
    assert.throws(
      () => AutoMovieGeometryModel.restExtent([]),
      RangeError,
    );
    const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const rotated = AutoMovieGeometryModel.restExtent([
      {
        geometry: {
          type: "primitive",
          shape: { type: "box", width: 2, height: 1, depth: 0.5 },
        },
        transform: {
          translation: { x: 10, y: -3, z: 4 },
          rotation: quarterY,
          scale: { x: 2, y: 1, z: 4 },
        },
      },
    ]);
    // Scaled half-extents (2, 0.5, 1) rotated 90 deg about Y become (1, 0.5, 2) around (10, -3, 4).
    assert.ok(Math.abs(rotated.min.x - 9) < 1e-12);
    assert.ok(Math.abs(rotated.max.x - 11) < 1e-12);
    assert.ok(Math.abs(rotated.min.y - -3.5) < 1e-12);
    assert.ok(Math.abs(rotated.max.y - -2.5) < 1e-12);
    assert.ok(Math.abs(rotated.min.z - 2) < 1e-12);
    assert.ok(Math.abs(rotated.max.z - 6) < 1e-12);

    // N=8 vs 2N=16 mesh parts read each coordinate exactly once.
    for (const partCount of [8, 16]) {
      let reads: number = 0;
      const meshParts = Array.from({ length: partCount }, (_, i) => {
        const raw: number[] = [i, 0, 0, i + 1, 2, 3, i, 2, 0];
        const positions: number[] = new Proxy(raw, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
            return Reflect.get(target, prop, receiver);
          },
        });
        return {
          geometry: {
            type: "mesh" as const,
            mesh: { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null },
          },
          transform: identity(),
        };
      });
      const extent = AutoMovieGeometryModel.restExtent(meshParts);
      assert.equal(extent.min.x, 0);
      assert.equal(extent.max.x, partCount);
      assert.equal(extent.max.y, 2);
      assert.equal(extent.max.z, 3);
      assert.equal(reads, partCount * 9);
    }
  });

  test("AutoMovieGeometryModel.install caches cold vs repeat compiles, isolates color edits from form builds, and preserves revert parity", () => {
    let assemblies: number = 0;
    let formBuilds: number = 0;
    const store: Map<string, { revision: number; value: IAutoMovieModelDeclaration }> = new Map();
    const cache: Map<string, { readonly result: unknown; readonly opaque: boolean; readonly reads: ReadonlyMap<string, number> }> = new Map();
    const activeReads: Map<string, number>[] = [];

    const registry: IAutoMovieCompilerRegistry = {
      register(definition) {
        return (context, key) => {
          const projected = definition.key ? definition.key(key.input) : key.input;
          const cacheKey = `${definition.name}:${digestTestContent(projected)}`;
          const entry = cache.get(cacheKey);
          if (entry) {
            let valid: boolean = true;
            for (const [id, rev] of entry.reads) {
              if ((store.get(id)?.revision ?? -1) !== rev) {
                valid = false;
                break;
              }
            }
            if (valid) {
              const parent = activeReads[activeReads.length - 1];
              if (parent) for (const [id, rev] of entry.reads) parent.set(id, rev);
              return (entry.opaque ? entry.result : structuredClone(entry.result)) as never;
            }
          }
          if (definition.name === "model.assembly") ++assemblies;
          if (definition.name === "model.form") ++formBuilds;
          const ownReads: Map<string, number> = new Map();
          activeReads.push(ownReads);
          let result: unknown;
          try {
            result = definition.execute(context, key);
          } finally {
            activeReads.pop();
          }
          const parent = activeReads[activeReads.length - 1];
          if (parent) for (const [id, rev] of ownReads) parent.set(id, rev);
          const opaque: boolean = Boolean(definition.opaque);
          cache.set(cacheKey, { result: opaque ? result : structuredClone(result), opaque, reads: ownReads });
          return (opaque ? result : structuredClone(result)) as never;
        };
      },
    };

    const setModel = (width: number, color: string): void => {
      const prev: number = store.get("widget")?.revision ?? 0;
      store.set("widget", {
        revision: prev + 1,
        value: widgetModel({
          draw: { family: "widget", units: { width: "m" }, fixed: { width } },
          parts: [
            {
              id: "shape",
              color,
              shape: { type: "box", width: { dimension: "width" }, height: 1, depth: 1 },
            },
          ],
        }),
      });
    };

    const installed = AutoMovieGeometryModel.install(registry);
    const request = {
      get model() { return view; },
      environment: undefined as never,
      motion: undefined as never,
      staging: undefined as never,
      with: () => request,
      run: (_site: unknown, operation: (ctx: never) => unknown) =>
        operation({
          digest: digestTestContent,
          size: (v: unknown) => digestTestContent(v).length,
          member: (type: string, id: string) => {
            if (type !== "model") return undefined;
            const entry = store.get(id);
            activeReads[activeReads.length - 1]?.set(id, entry?.revision ?? -1);
            if (!entry) return undefined;
            const rec = entry.value as unknown as Record<string, unknown>;
            return {
              id,
              field: (name: string) => (Object.hasOwn(rec, name) ? { value: rec[name] } : undefined),
              child: () => undefined,
            };
          },
          index: () => [],
          service: (_name: string, fn: (input: never) => unknown, input: never) => fn(input),
        } as never),
    };
    const view: IAutoMovieCompilerModel = installed(request as never);

    setModel(0.4, "#111111");
    const first = view.compile("widget");
    assert.ok(first.success);
    const coldAssemblies: number = assemblies;
    const coldForms: number = formBuilds;
    assert.equal(coldAssemblies, 1);
    assert.equal(coldForms, 1);

    // Repeat compile reuses cached publication with zero assembly or form rebuilds.
    const repeat = view.compile("widget");
    assert.ok(repeat.success);
    assert.equal(assemblies, coldAssemblies);
    assert.equal(formBuilds, coldForms);
    assert.equal(repeat.value.key, first.value.key);

    // Color-only edit reassembles materials without rebuilding solid forms.
    setModel(0.4, "#224466");
    const recolored = view.compile("widget");
    assert.ok(recolored.success);
    assert.equal(formBuilds, coldForms);

    // Geometry width edit builds a new form; revert to original width+color reuses cached assembly & key.
    setModel(0.8, "#111111");
    const widened = view.compile("widget");
    assert.ok(widened.success);
    assert.notEqual(widened.value.key, first.value.key);
    assert.equal(formBuilds, coldForms + 1);
    const afterEditAssemblies: number = assemblies;

    setModel(0.4, "#111111");
    const reverted = view.compile("widget");
    assert.ok(reverted.success);
    assert.equal(reverted.value.key, first.value.key);
    assert.equal(assemblies, afterEditAssemblies);
  });
});
