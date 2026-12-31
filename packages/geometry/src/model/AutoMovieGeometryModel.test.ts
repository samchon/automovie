import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDrawing,
  IAutoMovieModelPart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { saloonSpace } from "../internal/test/part-model/saloonSpace";
import { AutoMovieGeometryModel } from "./AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartPoseReader } from "./IAutoMovieGeometryPartPoseReader";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

const boxLeaf = (w: number, h: number = 0.2, d: number = 0.2): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: w, height: h, depth: d },
    color: "#778899",
    roughness: 0.5,
    weight: { type: "measured", kg: 2 },
  },
  ports: { base: port(0, 0, 0), top: port(0, h, 0) },
});

function hingedAssembly(armWidth: number = 0.3): IAutoMoviePartAssembly {
  return {
    type: "assembly",
    base: "post",
    uses: {
      post: { part: boxLeaf(0.2, 1, 0.2) },
      arm: { part: boxLeaf(armWidth, 0.2, 0.2) },
    },
    joins: {
      swing: {
        type: "hinge",
        from: { use: "post", name: "top" },
        to: { use: "arm", name: "base" },
        range: [0, 90],
      },
    },
    ports: {
      base: { use: "post", name: "base" },
      tip: { use: "arm", name: "top" },
    },
    controls: {
      angle: { joint: "swing" },
    },
  };
}

describe("AutoMovieGeometryModel public API", (): void => {
  test("model group inspection resolves chosen identifiers and keeps declarations out of inactive branches", () => {
    const rows: string[] = [];
    const issues: (readonly (string | number)[])[] = [];
    const count = { name: "members", value: 2, least: 1, reason: "Whole members." };
    AutoMovieGeometryModel.visitModelGroups([
      {
        index: "row", count, first: 1, when: { axis: "panel", option: "on" },
        each: {
          drawings: [{ part: "plate{row}", form: { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.1 } }],
          groups: [{ index: "col", count, each: {
            repeats: [{
              parts: ["pin{row}-{col}"], count: 2, spacing: 1, course: { type: "line", along: "x", align: "min" },
            }],
          } }],
        },
      },
      { index: "bad", count: { ...count, value: -1 }, when: { axis: "panel", option: "off" } },
      { index: "bad", count, when: { axis: "absent", option: "on" } },
    ], { panel: "on" }, (issue) => issues.push(issue.segments), (body) => {
      for (const { part } of body.drawings ?? []) rows.push(String(part));
      for (const { parts } of body.repeats ?? []) rows.push(...(parts ?? []));
    });
    assert.deepEqual(rows, ["plate1", "pin1-0", "pin1-1", "plate2", "pin2-0", "pin2-1"]);
    assert.deepEqual(issues, [["groups", 2, "when", "axis"]]);
  });

  test("buildForms preserves ordered findings when a local cast misses or needs another part", () => {
    const build = (part: string | null, z: number) => {
      const to = { part: null, offset: { x: 2, y: 1 } };
      const cast = {
        from: to, toward: { x: -1, y: 0, z: 0 },
        stop: { plane: { part, turn: { z } } },
      };
      return AutoMovieGeometryModel.buildForms({
        physical: true,
        shape: {
          type: "strut", from: { part: null, cast }, to,
          wall: { from: { outer: 0.125 }, to: { outer: 0.125 } },
        },
      });
    };
    const valid = build(null, 90);
    assert.equal(valid.success, true);
    const fix = "Correct the dimensions, topology or placement of this form.";
    for (const [part, reason] of [
      [null, "No finite intersection with a cast stop"],
      ["outside", "Resolve bar endpoints before constructing their common form"],
    ] as const) {
      assert.deepEqual(build(part, 0), {
        success: false, value: null,
        errors: [{
          domain: "compiler", severity: "error", producer: "model.form", kind: "range",
          segments: [], value: "strut", path: "", sources: [], iterations: [], reason, expected: fix, fix,
        }],
      });
      assert.deepEqual(build(null, 90), valid);
    }
  });

  test("assemblePart, buildForms, drawForm, finishPartMass, realizePartAppearance, partFreedoms, and part-input callbacks reuse shared builds", (): void => {
    // 1. buildForms and drawForm build exact forms/meshes and stay stateless across edit/undo.
    const boxShape = { type: "box" as const, width: 0.4, height: 0.2, depth: 0.3 };
    const builtA = AutoMovieGeometryModel.buildForms({ shape: boxShape, physical: true });
    assert.equal(builtA.success, true);
    assert.ok(builtA.value !== null && builtA.value.length > 0);
    const bevelForm: Exclude<IAutoMovieModelDrawing["form"], { readonly type: "finish" | "truncate" }> = {
      type: "bevel",
      width: 0.4,
      height: 0.2,
      depth: 0.3,
      inset: 0.02,
    };
    const drawnA = AutoMovieGeometryModel.drawForm(bevelForm);
    assert.equal(drawnA.success, true);
    assert.ok(drawnA.value !== null && drawnA.value.positions.length > 0);
    const drawnEdit = AutoMovieGeometryModel.drawForm({ ...bevelForm, width: 0.8 });
    assert.equal(drawnEdit.success, true);
    assert.notDeepEqual(drawnEdit.value?.positions, drawnA.value?.positions);
    assert.deepEqual(AutoMovieGeometryModel.drawForm(bevelForm).value, drawnA.value);

    // 2. assemblePart deduplicates repeated shapes via formsOf and supports mass: "omit" -> finishPartMass.
    for (const copiesCount of [4, 8]) {
      let formsCalls: number = 0;
      let copyCalls: number = 0;
      const copies = Array.from({ length: copiesCount }, (_, i) => ({
        key: `k${i}`,
        frame: { xyz: [i * 0.5, 0, 0] as readonly [number, number, number], xyzw: [0, 0, 0, 1] as readonly [number, number, number, number] },
      }));
      const root: IAutoMoviePartUse = {
        part: {
          type: "assembly",
          base: "hub",
          uses: {
            hub: { part: boxLeaf(0.2, 0.2, 0.2) },
            spokes: { part: boxLeaf(0.1, 0.1, 0.1), copies },
          },
          joins: {},
        },
      };
      const omitted = AutoMovieGeometryModel.assemblePart({
        id: "wheel",
        root,
        mass: "omit",
        formsOf: (input) => {
          ++formsCalls;
          return AutoMovieGeometryModel.buildForms(input);
        },
        resolveCopy: (path) => {
          ++copyCalls;
          return path.length === 2 ? { part: boxLeaf(0.1, 0.1, 0.1) } : null;
        },
      });
      assert.equal(omitted.success, true);
      assert.ok(omitted.value !== null);
      // Only 2 distinct leaf shapes (hub + spokes) are built regardless of copiesCount = 4 or 8.
      assert.equal(formsCalls, 2);
      assert.equal(copyCalls, copiesCount);
      assert.ok(omitted.value.deferredMass !== undefined && omitted.value.deferredMass.length > 0);
      assert.equal(Object.keys(omitted.value.moments).length, 0);

      const finished = AutoMovieGeometryModel.finishPartMass(omitted.value);
      assert.equal(finished.deferredMass, undefined);
      assert.ok(Object.keys(finished.moments).length > 0);
    }

    // 3. resolve and resolveCompiled callbacks reuse precompiled child subtrees with zero rebuilds.
    const childUse: IAutoMoviePartUse = { part: boxLeaf(0.3, 0.3, 0.3) };
    let resolveRawCalls: number = 0;
    const rawAssembled = AutoMovieGeometryModel.assemblePart({
      id: "parent-raw",
      root: {
        part: {
          type: "assembly",
          base: "child",
          uses: { child: { part: { type: "reference", target: "part-model", id: "sub" } } },
          joins: {},
        },
      },
      resolve: (id) => {
        ++resolveRawCalls;
        return id === "sub" ? childUse : null;
      },
    });
    assert.equal(rawAssembled.success, true);
    assert.equal(resolveRawCalls, 1);

    const subCompiled = AutoMovieGeometryModel.assemblePart({ id: "sub", root: childUse });
    assert.equal(subCompiled.success, true);
    let resolveCompiledCalls: number = 0;
    let parentFormsCalls: number = 0;
    const reused = AutoMovieGeometryModel.assemblePart({
      id: "parent-compiled",
      root: {
        part: {
          type: "assembly",
          base: "child",
          uses: { child: { part: { type: "reference", target: "part-model", id: "sub" } } },
          joins: {},
        },
      },
      resolveCompiled: (id) => {
        ++resolveCompiledCalls;
        return id === "sub" ? subCompiled.value! : null;
      },
      formsOf: (input) => {
        ++parentFormsCalls;
        return AutoMovieGeometryModel.buildForms(input);
      },
    });
    assert.equal(reused.success, true);
    assert.equal(resolveCompiledCalls, 1);
    assert.equal(parentFormsCalls, 0);

    // 4. realizePartAppearance (incl. drawingOf callback) leaves compiled geometry immutable.
    const lowAppearance = AutoMovieGeometryModel.realizePartAppearance(subCompiled.value!, {
      detail: "low",
    });
    assert.equal(lowAppearance.success, true);
    assert.equal(lowAppearance.value, subCompiled.value!.scene);
    const bevelCompiled = AutoMovieGeometryModel.assemblePart({
      id: "beveled",
      detail: "high",
      root: {
        part: {
          ...boxLeaf(0.4, 0.2, 0.3),
          drawing: bevelForm,
        },
      },
    });
    assert.equal(bevelCompiled.success, true);
    let drawingCalls: number = 0;
    const highAppearance = AutoMovieGeometryModel.realizePartAppearance(bevelCompiled.value!, {
      detail: "high",
      drawingOf: (form) => {
        ++drawingCalls;
        return AutoMovieGeometryModel.drawForm(form);
      },
    });
    assert.equal(highAppearance.success, true);
    assert.ok(highAppearance.value !== null);
    assert.equal(drawingCalls, 1);

    // 5. partFreedoms counts movable joint axes cleanly.
    const hinged = AutoMovieGeometryModel.assemblePart({
      id: "door-arm",
      root: { part: hingedAssembly() },
    });
    assert.equal(hinged.success, true);
    const freedoms = AutoMovieGeometryModel.partFreedoms(hinged.value!);
    assert.equal(
      Object.values(freedoms).reduce((sum: number, count: number) => sum + count, 0),
      1,
    );
  });

  test("preparePart and IAutoMovieGeometryPartPoseReader evaluate pose, linkFrame, linkFrameResult, solids, webs, and driveInertia with reuse and edit/undo parity", (): void => {
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: "crane",
      root: { part: hingedAssembly(0.4) },
    });
    assert.equal(assembled.success, true);
    const compiled: IAutoMovieGeometryPartCompiled = assembled.value!;
    const prepared = AutoMovieGeometryModel.preparePart(compiled, {
      ports: ["base", "tip"],
      controls: ["angle"],
    });
    assert.equal(prepared.success, true);
    const reader: IAutoMovieGeometryPartPoseReader = prepared.value!;

    // pose, linkFrame, linkFrameResult, solids, webs, driveInertia across repeated angles and edit/undo.
    const pose0 = reader.pose({ angle: 0 });
    const pose45 = reader.pose({ angle: 45 });
    const pose0Back = reader.pose({ angle: 0 });
    assert.equal(pose0.success, true);
    assert.equal(pose45.success, true);
    assert.notDeepEqual(pose45.value?.ports.tip, pose0.value?.ports.tip);
    assert.deepEqual(pose0Back.value, pose0.value);

    const targetLink: string = Object.values(compiled.links)[0]!;
    const lf = reader.linkFrame(targetLink, { angle: 30 });
    const lfr = reader.linkFrameResult(targetLink, { angle: 30 });
    assert.ok(lf !== null);
    assert.equal(lfr.success, true);
    assert.deepEqual(lfr.value, lf);
    assert.equal(reader.linkFrame("no-such-link", { angle: 0 }), null);
    assert.equal(reader.linkFrameResult("no-such-link", { angle: 0 }).success, false);

    const solids0 = reader.solids({ angle: 0 });
    const solids45 = reader.solids({ angle: 45 });
    const solidsUndo = reader.solids({ angle: 0 });
    assert.equal(solids0.success, true);
    assert.equal(solids45.success, true);
    assert.ok((solids0.value?.length ?? 0) > 0);
    assert.deepEqual(solidsUndo.value, solids0.value);

    const webs0 = reader.webs({ angle: 0 });
    assert.equal(webs0.success, true);
    assert.deepEqual(webs0.value, {});

    const load = reader.driveInertia("angle");
    assert.equal(load.success, true);
    assert.ok(load.value !== null && load.value.mass > 0 && load.value.axisInertia >= 0);
    assert.equal(reader.driveInertia("missing").success, false);

    // Fresh reader matches bit-for-bit.
    const freshPrepared = AutoMovieGeometryModel.preparePart(compiled, {
      ports: ["base", "tip"],
      controls: ["angle"],
    });
    assert.equal(freshPrepared.success, true);
    assert.deepEqual(freshPrepared.value!.pose({ angle: 45 }).value, pose45.value);
    assert.deepEqual(freshPrepared.value!.solids({ angle: 0 }).value, solids0.value);
  });

  test("resolveDraw, holdsChoice, evaluatePartExpression, findUnreadNames, measurePartFills, restExtent, and assembleModel satisfy contracts", (): void => {
    // 1. resolveDraw resolves dependent laws with deterministic seed and edit/undo parity.
    const drawInput = {
      family: "panel",
      units: { width: "m" as const, height: "m" as const },
      fixed: { width: 2 },
      laws: { height: { operator: "*" as const, left: { dimension: "width" }, right: 0.5 } },
      seed: 7,
    };
    const drawA = AutoMovieGeometryModel.resolveDraw(drawInput);
    const drawEdit = AutoMovieGeometryModel.resolveDraw({ ...drawInput, fixed: { width: 4 } });
    const drawUndo = AutoMovieGeometryModel.resolveDraw(drawInput);
    assert.equal(drawA.success, true);
    assert.equal(drawA.value?.dimensions.height, 1);
    assert.equal(drawEdit.value?.dimensions.height, 2);
    assert.deepEqual(drawUndo.value, drawA.value);

    // 2. holdsChoice evaluates single and list conditions and reports unknown axes.
    const faults: unknown[] = [];
    assert.equal(
      AutoMovieGeometryModel.holdsChoice({ style: "wood" }, { axis: "style", option: "wood" }, (f) => faults.push(f)),
      true,
    );
    assert.equal(faults.length, 0);
    assert.equal(
      AutoMovieGeometryModel.holdsChoice({ style: "wood" }, { axis: "missing", option: "a" }, (f) => faults.push(f)),
      false,
    );
    assert.equal(faults.length, 1);

    // 3. evaluatePartExpression evaluates arithmetic + unit check and refuses mismatches.
    const exprRes = AutoMovieGeometryModel.evaluatePartExpression(
      { operator: "+", left: { dimension: "a" }, right: { dimension: "b" } },
      { a: 1.5, b: 2.5 },
      { a: "m", b: "m" },
      "m",
    );
    assert.equal(exprRes.success, true);
    assert.equal(exprRes.value, 4);
    const badUnit = AutoMovieGeometryModel.evaluatePartExpression(
      { dimension: "a" },
      { a: 1 },
      { a: "m" },
      "deg",
    );
    assert.equal(badUnit.success, false);

    // 4. findUnreadNames (including IAutoMovieGeometryUnreadNamesInput.resolve) reports unread controls/sizes without mutation.
    let unreadResolveCalls: number = 0;
    const unread = AutoMovieGeometryModel.findUnreadNames({
      id: "check-unread",
      root: {
        part: {
          type: "assembly",
          base: "sub",
          uses: { sub: { part: { type: "reference", target: "part-model", id: "leaf-ref" } } },
          joins: {},
        },
      },
      resolve: (id) => {
        ++unreadResolveCalls;
        return id === "leaf-ref" ? { part: boxLeaf(0.2) } : null;
      },
    });
    assert.equal(unread.success, true);
    assert.equal(unreadResolveCalls, 1);
    assert.deepEqual(unread.value?.items, []);

    // 5. assembleModel, measurePartFills, and restExtent work across arbitrary parts.
    const sceneRes = AutoMovieGeometryModel.assembleModel({
      id: "crate",
      name: "Crate",
      materials: [],
      parts: [
        {
          id: "body",
          name: "body",
          geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 3 } },
          material: null,
          attachedBone: null,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    });
    assert.equal(sceneRes.success, true);
    assert.ok(sceneRes.value !== null);
    const extent = AutoMovieGeometryModel.restExtent(sceneRes.value.parts);
    assert.ok(Math.abs(extent.max.x - extent.min.x - 2) <= 1e-9);
    assert.ok(Math.abs(extent.max.y - extent.min.y - 1) <= 1e-9);
    assert.ok(Math.abs(extent.max.z - extent.min.z - 3) <= 1e-9);

    const fills = AutoMovieGeometryModel.measurePartFills({ scene: sceneRes.value });
    assert.equal(fills.success, true);
    assert.deepEqual(fills.value, []);

    const emptyParts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[] = [];
    assert.throws(() => AutoMovieGeometryModel.restExtent(emptyParts));
  });

  test("resolvePartSpace, prepareOpeningBlockers, preparePartOpeningPassage, evaluatePartOpeningPassage, and install support callbacks, reuse, and edit/undo parity", (): void => {
    const baseSaloon = saloonSpace("room");
    const leafUse: IAutoMoviePartUse = { part: boxLeaf(0.4, 0.8, 0.4) };
    const baseCompiled = AutoMovieGeometryModel.assemblePart({ id: "prop", root: leafUse });
    assert.equal(baseCompiled.success, true);

    const makeSpace = (offsetX: number): IAutoMoviePartSpace => ({
      ...baseSaloon,
      places: [
        ...baseSaloon.places,
        {
          name: "propRef",
          frame: { xyz: [offsetX, 0, 2] as const, xyzw: [0, 0, 0, 1] as const },
          use: { part: { type: "reference", target: "part-model", id: "prop" } },
        },
        {
          name: "copiesBox",
          frame: { xyz: [3, 0, 2] as const, xyzw: [0, 0, 0, 1] as const },
          use: {
            part: {
              type: "assembly",
              base: "one",
              uses: {
                one: {
                  part: boxLeaf(0.2, 0.2, 0.2),
                  copies: [{ key: "c0", frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const } }],
                },
              },
              joins: {},
            },
          },
        },
      ],
    });

    let assembleUseCalls: number = 0;
    let resolveCompiledCalls: number = 0;
    let resolveCopyCalls: number = 0;
    let scaleOfCalls: number = 0;

    const first = AutoMovieGeometryModel.resolvePartSpace({
      space: makeSpace(1),
      assembleUse: () => {
        ++assembleUseCalls;
        return undefined;
      },
      resolveCompiled: (id) => {
        ++resolveCompiledCalls;
        return id === "prop" ? baseCompiled.value! : null;
      },
      resolveCopy: () => {
        ++resolveCopyCalls;
        return null;
      },
      scaleOf: () => {
        ++scaleOfCalls;
        return undefined;
      },
    });
    assert.equal(first.success, true);
    assert.ok(first.value !== null);
    assert.ok(assembleUseCalls > 0);
    assert.ok(resolveCompiledCalls >= 1);
    assert.ok(resolveCopyCalls >= 1);
    assert.ok(scaleOfCalls >= 1);

    // Edit and undo via previous preserves fresh parity without rebuilding untouched siblings.
    const pureSpace = (x: number): IAutoMoviePartSpace => ({
      ...baseSaloon,
      places: [
        ...baseSaloon.places,
        { name: "mover", frame: { xyz: [x, 0, 2], xyzw: [0, 0, 0, 1] }, use: leafUse },
      ],
    });
    const coldA = AutoMovieGeometryModel.resolvePartSpace({ space: pureSpace(1) });
    assert.equal(coldA.success, true);
    const edited = AutoMovieGeometryModel.resolvePartSpace({
      space: pureSpace(1.5),
      previous: coldA.value!,
    });
    assert.equal(edited.success, true);
    const undone = AutoMovieGeometryModel.resolvePartSpace({
      space: pureSpace(1),
      previous: edited.value!,
    });
    assert.equal(undone.success, true);
    assert.deepEqual(undone, coldA);

    // prepareOpeningBlockers, preparePartOpeningPassage, and evaluatePartOpeningPassage.
    const opening = coldA.value!.openings[0]!;
    const farSolid: IAutoMoviePhysicalShape = {
      id: "far",
      material: "wood",
      kind: "box",
      halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
      transform: { position: { x: 2, y: 1, z: 10 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const blockers = AutoMovieGeometryModel.prepareOpeningBlockers([farSolid]);
    assert.ok(blockers !== null);
    const passageReader = AutoMovieGeometryModel.preparePartOpeningPassage(opening, [farSolid]);
    const open0 = passageReader({ left: 0, right: 0 });
    const open90 = passageReader({ left: 90, right: 90 });
    const open0Again = passageReader({ left: 0, right: 0 });
    assert.equal(open0.success, true);
    assert.equal(open90.success, true);
    assert.deepEqual(open0Again.value, open0.value);
    assert.deepEqual(
      AutoMovieGeometryModel.evaluatePartOpeningPassage(opening, { left: 0, right: 0 }, [farSolid]).value,
      open0.value,
    );

    // install registers model queries once into caller-owned registry cleanly.
    const registered: string[] = [];
    const registry: IAutoMovieCompilerRegistry = {
      register(definition) {
        registered.push(definition.name);
        return (context, key) => definition.execute(context, key);
      },
    };
    const installed = AutoMovieGeometryModel.install(registry);
    assert.ok(installed !== null && registered.length > 0);
  });
});
