import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompiler } from "@automovie/compiler";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

const square = { id: "blank", width: 0.2, length: 0.2, allowance: 0.005 };

it("fits a local run to an external port and carries conditional references through the cut", () => {
  const host = G.strip({ ...square, id: "host", free: { bottom: "base", left: "side", right: "side" } });
  const x = { at: 0, plus: { width: 1 } };
  const tab = G.panel({
    id: "tab", grain: { x: 1, y: 0 },
    runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
      { id: "right", from: { x, y: 0 }, allowance: 0, opening: "side" },
      { id: "tip", from: { x, y: 0.08 }, allowance: 0, opening: "tip" },
      { id: "left", from: { x: 0, y: 0.08 }, allowance: 0, opening: "side" },
    ],
  });
  const when = { figure: "depth", positive: true };
  const block = G.block({
    id: "flap", ports: { "waist.frontLeft": tab.ports.base!, host: host.ports.top! },
    part: {
      ...tab, figures: [{ id: "depth", value: 0.08 }],
      unknowns: [{ id: "width", from: "depth", below: 0.5 }],
      solve: [{ when, unknowns: ["width"], lengths: [{ runs: tab.ports.base!.runs, equals: { runs: host.ports.top!.runs } }] }],
      sites: [{ type: "ledge", id: "edge", when, at: { type: "run", piece: "tab", run: "tip" } }],
      finishes: [{ opening: "tip", plies: 2 }],
      passages: [{ opening: "tip", girth: 0.18 }],
      limits: [{ path: "width", when, value: x, above: "depth", reason: "wide tab" }],
    },
  });
  const cut = cutGarment(G.draft(undefined, {
    id: "flap", density: 0.2, parts: [host, block,
      G.join({ id: "base", a: block.ports.host!, b: block.ports["waist.frontLeft"]! })],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.ok(nclose(cut.value.solution["flap.width"]!, 0.2, 1e-9));
  assert.equal(cut.value.topology!.rims.length, 1);
  assert.equal(cut.value.topology!.sites![0]!.id, "flap.edge");
  assert.equal(cut.value.topology!.finishes![0]!.opening, "flap.tip");
});

it("sews scoped halves of a two-colour pennant, including an external overlay", () => {
  const half = G.strip({ ...square, free: { top: "rim", bottom: "hem", left: "edge" } });
  const a = G.block({ id: "red", part: half });
  const b = G.block({ id: "blue", part: half });
  const loop = G.strap({ id: "loop", width: 0.02, length: 0.08, allowance: 0, free: { top: "tip" } });
  const cut = cutGarment(G.draft(undefined, {
    id: "pennant", density: 0.2, parts: [
      a, b, G.join({ id: "centre", a: a.ports.right!, b: b.ports.right! }),
      loop, G.overlay({ id: "mount", port: loop.ports.bottom!,
        onto: { piece: "red.blank", points: [{ x: 0.06, y: 0.1 }, { x: 0.08, y: 0.1 }] } }),
      { holds: [{ opening: "red.rim" }] },
    ],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const { outlines, topology } = cut.value;
  assert.deepEqual(outlines.map((o) => o.panel), ["red.blank", "blue.blank", "loop"]);
  assert.ok(nclose(outlines[1]!.cutArea, 0.0441, 1e-10));
  assert.equal(topology!.seams.length, 1);
  assert.ok(topology!.overlays![0]!.above.length >= 2);
  assert.ok(topology!.rims.some((rim) => rim.names.includes("blue.hem")));
  assert.equal(cut.value.holds[0]!.opening, "red.rim");
});

it("pairs matching notches across blocks independently on each seam", () => {
  function panel(id: string, at: number, left: string): G.IBlock {
    return G.block({
      id,
      part: G.panel({
        id: "panel", grain: { x: 0, y: 1 },
        runs: [
          { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "base" },
          { id: "right", from: { x: 0.2, y: 0 }, allowance: 0, notches: [{ id: "tailor", at }] },
          { id: "top", from: { x: 0.2, y: 0.3 }, allowance: 0, opening: "rim" },
          { id: "left", from: { x: 0, y: 0.3 }, allowance: 0, notches: [{ id: left, at }] },
        ],
      }),
    });
  }
  const red = panel("red", 0.3, "tailor");
  const cut = (blue: G.IBlock) => cutGarment(G.draft(undefined, {
    id: "sleeve", density: 0.2, parts: [
      red, blue,
      G.join({ id: "front", a: red.ports.right!, b: blue.ports.left! }),
      G.join({ id: "back", a: blue.ports.right!, b: red.ports.left! }),
    ],
  }));
  const matched = cut(panel("blue", 0.7, "tailor"));
  assert.ok(matched.success, matched.success ? "" : JSON.stringify(matched.errors));
  const { seams, flat, particles, rims } = matched.value.topology!;
  assert.equal(rims.length, 2);
  assert.deepEqual(seams.map((s) => s.id), ["front", "back"]);
  for (const seam of seams) {
    assert.deepEqual(seam.notches.filter((id) => id !== null), ["tailor"]);
    const station: number = seam.notches.indexOf("tailor");
    const a: number = seam.a[station]!;
    const b: number = seam.b[station]!;
    assert.equal(particles[a], particles[b]);
    for (const vertex of [a, b])
      assert.ok(nclose(flat[vertex]!.y, seam.id === "front" ? 0.09 : 0.21, 1e-10));
  }
  const mixed = cut(panel("blue", 0.7, "other"));
  assert.ok(!mixed.success && mixed.errors.some((e) => e.reason.includes("Unpaired notch tailor")));
  assert.deepEqual(mixed.value!.topology!.seams.map((s) => s.id), ["back"]);
});

it("closes a dart, presses a pleat and leaves both ends of a tube open", () => {
  const sheet = G.strip({ ...square, free: { top: "top", bottom: "bottom", left: "edge", right: "edge" } });
  const wedge = G.dart({ piece: sheet.pieces[0]!, run: "top", at: 0.05, depth: 0.06, intake: 0.02 });
  const line = (x: number) => [{ x, y: 0 }, { x, y: 0.2 }];
  const cut = cutGarment(G.draft(undefined, {
    id: "bellows", density: 0.2, spacing: 0.04, parts: [
      wedge,
      G.pleat({ id: "flute", piece: "blank", ridge: line(0.04), valley: line(0.08) }),
      G.tube({ ...square, id: "neck", top: "mouth", bottom: "base" }),
    ],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const surface = cut.value.topology!;
  assert.equal(surface.rims.length, 3);
  assert.equal(surface.seams.length, 3);
  assert.ok(surface.folds!.every((fold) => fold.edges.length > 0));
  assert.deepEqual(surface.folds!.map((f) => f.degrees), [-180, 180]);
  assert.ok(nclose(cut.value.pattern.panels[0]!.darts![0]!.apex.y, 0.14, 1e-10));
});

it("keeps all four asymmetric arcs and external names when reusing a component", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const extent of [0.11, 0.16]) {
      const points = [[extent, 0], [0, -0.08], [-0.09, 0], [0, 0.13]] as const;
      const positions = [0, 2].flatMap((y) => points.flatMap(([x, z]) => [x, y, z]));
      const indices = points.flatMap((_, i) => {
        const j = (i + 1) % 4;
        return [i, j, j + 4, i, j + 4, i + 4];
      });
      const id = `stand${extent}`;
      const added = compiler.add({
        type: "dressing", id, layers: [],
        wearer: { type: "surface", positions, indices, joints: {}, sections: { waist: { x: 0, y: 1, z: 0 } } },
      });
      assert.ok(added.success);
      const dressing = { target: "dressing", id } as const;
      const waist = compiler.model.product(dressing, { type: "section", name: "waist" });
      assert.ok(waist.success, waist.success ? "" : JSON.stringify(waist.errors));
      assert.equal(new Set(G.QUARTERS.map((key) => waist.value[key])).size, 4);
      const parts = G.QUARTERS.map((arc): G.IComponent => {
        const x = { at: 0, plus: { width: 1 } };
        const chart = G.panel({
          id: "quarter", grain: { x: 1, y: 0 },
          points: [{ type: "point", id: "corner", x, y: 0.1 }],
          placement: { translation: { x, y: 0, z: 0 }, around: "waist" },
          runs: [
            { id: "hem", from: { x: 0, y: 0 }, allowance: 0, opening: "hem" },
            { id: "right", from: { x, y: 0 }, allowance: 0, opening: "edge" },
            { id: "waist", from: "corner", allowance: 0, opening: "waist" },
            { id: "left", from: { x: 0, y: 0.1 }, allowance: 0, opening: "edge" },
          ],
        });
        return {
          id: arc, part: {
            ...chart, figures: [
              { id: "waist", value: { type: "section", section: "waist", arc } },
              { id: "width", value: { type: "sum", values: ["waist", 0.01] } },
            ],
          }, ports: { [`waist.${arc}`]: chart.ports.waist! },
        };
      });
      const cut = compiler.model.product(G.draft(undefined, { id: "tabs", density: 0.2, parts }), { type: "cut", dressing });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      for (const [i, arc] of G.QUARTERS.entries()) {
        assert.ok(nclose(cut.value.outlines[i]!.grossArea, (waist.value[arc] + 0.01) / 10, 1e-10));
        assert.equal(cut.value.placements[`${arc}.quarter`]!.around, "waist");
      }
    }
  } finally {
    compiler.close();
  }
});

it("reports the scoped bad measurement and rejects unequal seam lengths", () => {
  const a = G.strip({ ...square, id: "a", free: { bottom: "edge", left: "edge", top: "edge" } });
  const b = G.strip({ ...square, id: "b", length: 0.3, free: { bottom: "edge", left: "edge", top: "edge" } });
  const mismatch = cutGarment(G.draft(undefined, { id: "bad", density: 0.2,
    parts: [a, b, G.join({ id: "side", a: a.ports.right!, b: b.ports.right! })] }));
  assert.ok(!mismatch.success && mismatch.errors.some((e) => e.path.includes("seams")));
  const bad = cutGarment(G.draft(undefined, { id: "bad", density: 0.2,
    parts: [{ id: "left", part: G.strip({ ...square, width: -0.1 }) }] }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("left.blank.width")));
});
