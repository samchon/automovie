import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieArchetypeDressing as D } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentFabric as F } from "./AutoMovieArchetypeGarmentFabric";
import { AutoMovieArchetypePatch as P } from "./AutoMovieArchetypePatch";
import { AutoMovieArchetypeDrape as S } from "./AutoMovieArchetypeDrape";

it("combines a patch and two independently placed sheets with ordered clearance and joint coverage", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const positions = [0,0,0, 1,0,0, 1,1,0, 0,1,0];
    const fabric = F.declare({ preset: "interlock", thickness: 0.002 });
    const base = { fabric, stretch: 0.05, clearance: 0.002, color: "#aabbcc" };
    const patch = P.draft(undefined, {
      density: fabric.density, cut: {
        id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
        shape: { type: "strip", width: 0.5, length: 0.9 },
        placement: { translation: { x: 0, y: 0, z: 0 } },
      },
    });
    const panel = G.strip({ id: "front", width: 0.5, length: 0.9, allowance: 0,
      free: { top: "neck", left: "side", right: "side", bottom: "hem" } });
    const sheet = S.draft(undefined, { density: fabric.density, cut: { panel: panel.pieces[0]!, straps: [], sites: [] } });
    const outer = (id: string, x: number, z: number) => D.layer({
      ...base, id, garment: sheet, at: { x, y: 0.05, z },
      placements: { front: { translation: { x: 0, y: 0, z: 0 } } },
      passages: [{ opening: "neck", girth: 0.4 }],
    });
    const stack = D.draft(undefined, {
      id: "stand", wearer: {
        type: "surface", positions, indices: [0,1,2, 0,2,3],
        joints: { base: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 } },
      },
      layers: [
        D.layer({ ...base, id: "base", garment: patch, at: { x: 0.3, y: 0.5, z: 0.01 } }),
        [outer("inner", 0.25, 0.02), outer("outer", 0.45, 0.03)],
      ],
      coverage: {
        standoff: { minimum: 0, maximum: 0.04 },
        regions: [{ name: "front", by: ["base", "outer"], parts: [{
          bounds: ["side", "up"].flatMap((joint) => [
            { type: "beyond" as const, from: ["base"], to: [joint], share: 0.1 },
            { type: "before" as const, from: ["base"], to: [joint], share: 0.9 },
          ]),
        }] }],
      },
    });
    const layers = compiler.model.product(stack, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    assert.deepEqual(layers.value.map((l) => l.id), ["base", "inner", "outer"]);
    for (const sheet of layers.value.slice(1))
      assert.ok(sheet.cut.topology!.rims[0]!.names.includes("neck"));
    const fit = compiler.model.product(stack, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    const report = fit.value.update(positions, fit.value.layers.map((l) => new Float32Array(l.positions.length)), true);
    assert.ok(report.success, JSON.stringify(report));
    assert.ok(nclose(report.regions[0]!.required, 0.64, 1e-6));
    assert.equal(report.regions[0]!.uncovered, 0);
    assert.equal(report.regions[0]!.unresolved, 0);
    const gaps = report.contacts!.filter((c) => c.inner !== null);
    assert.equal(gaps.length, 3);
    for (const gap of gaps)
      assert.ok(nclose(gap.gap, gap.inner === "base" && gap.outer === "outer" ? 0.018 : 0.008, 1e-6));
    const tight = compiler.model.product(D.draft(undefined, { ...stack, id: "tight", layers: [
      { ...outer("outer", 0.45, 0.03), clearance: 0 },
    ] }), { type: "layers" });
    assert.ok(!tight.success && tight.errors.some((e) => e.path.includes("clearance")));
  } finally {
    compiler.close();
  }
});

it("keeps valid placement overrides and reports each unknown piece on its layer", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const fabric = F.declare({ preset: "interlock", thickness: 0.002 });
    const frame = (x: number) => ({ translation: { x, y: 0, z: 0 } });
    const patch = P.draft(undefined, {
      density: fabric.density, cut: {
        id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
        shape: { type: "strip", width: 0.5, length: 0.9 }, placement: frame(0),
      },
    });
    assert.ok(compiler.add(patch).success);
    const base = D.layer({
      id: "base", garment: patch, fabric, color: "#aabbcc",
      stretch: 0.05, clearance: 0.002, at: { x: 0, y: 0, z: 0.01 },
    });
    const wearer = {
      type: "surface" as const, joints: {},
      positions: [0,0,0, 1,0,0, 1,1,0, 0,1,0], indices: [0,1,2, 0,2,3],
    };
    const reference = { type: "reference", target: "garment", id: patch.id, scope: [] } as const;
    for (const garment of [patch, reference]) {
      const outer = (placements: D.IParams["placements"]) => {
        const layer = D.layer({
          ...base, id: "outer", at: { x: 0, y: 0, z: 0.03 }, placements,
        });
        return garment.type === "reference" ? { ...layer, garment } : layer;
      };
      const layer = outer({
        typo: frame(1), gauze: frame(0.12), "absent.port": frame(2), ["__proto__"]: frame(3),
      });
      const stack = D.draft(undefined, {
        id: "stand", wearer, deviation: -0.001, layers: [base, layer],
      });
      const restored: typeof stack = JSON.parse(JSON.stringify(stack));
      const layers = compiler.model.product(restored, { type: "layers" });
      assert.ok(!layers.success);
      const paths = ["__proto__", "absent.port", "typo"].map((name) =>
        ["reference", "layers", 1, "placements", name]);
      assert.deepEqual(layers.errors.map((e) => [e.kind, ...e.segments]), paths);
      assert.deepEqual(layers.warnings?.map((w) => w.segments), [["deviation"]]);
      assert.deepEqual(layers.value!.map((l) => l.id), ["base", "outer"]);
      assert.ok(nclose(layers.value![0]!.surface.bounds!.min.x, -0.25, 1e-10));
      assert.ok(nclose(layers.value![1]!.surface.bounds!.min.x, -0.13, 1e-10));
      const fit = compiler.model.product(restored, { type: "fit" });
      assert.ok(!fit.success);
      assert.deepEqual(fit.errors.map((e) => [e.kind, ...e.segments]), paths);
      assert.deepEqual(fit.value!.layers.map((l) => l.name), ["base", "outer"]);
      const corrected = compiler.model.product(D.draft(undefined, {
        ...stack, layers: [base, outer({ gauze: frame(0.18) })],
      }), { type: "layers" });
      assert.ok(corrected.success, corrected.success ? "" : JSON.stringify(corrected.errors));
      assert.ok(nclose(corrected.value[1]!.surface.bounds!.min.x, -0.07, 1e-10));
    }
  } finally {
    compiler.close();
  }
});
