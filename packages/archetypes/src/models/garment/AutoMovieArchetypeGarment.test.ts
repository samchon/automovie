import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompiler, AutoMovieCompilerModel } from "@automovie/compiler";

import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

const square = { id: "blank", width: 0.2, length: 0.2, allowance: 0.005 };

it("keeps section ports on each block while assembling two rows of patches", () => {
  const rim = "rim.{i}";
  const column = (width: number) => {
    const patch = AutoMovieArchetypeGarment.strip({
      ...square, width, id: "pad.{i.row}.{i.column}",
      free: { left: rim, right: rim, top: rim, bottom: rim },
    });
    const pin = "pin.{i.row}.{i.column}";
    return {
      pieces: [{
        ...patch.pieces[0]!,
        points: [{ type: "point" as const, id: pin, x: 0.05, y: 0.1 }],
        placement: {
          around: "support.{i.row}", within: true as const, pivot: pin,
          translation: { x: { at: 0, plus: { step: "{i.column}" } }, y: 0, z: 0.02 },
        },
      }],
      ports: { "top.{i.row}.{i.column}": patch.ports.top! },
    };
  };
  const part: AutoMovieArchetypeGarment.IPart = {
    figures: [{ id: "step", value: 0.25 }],
    groups: [{
      index: "i",
      count: { name: "pads", value: 3, least: 1, reason: "each block carries patches" },
      sections: [{
        count: { name: "rows", value: 2, least: 1, reason: "rows hold two patches each" },
        each: [column(0.2), column(0.1)],
      }],
    }],
  };
  const faces = ["front", "back"];
  const blocks = faces.map((id) => AutoMovieArchetypeGarment.block({ id, part }));
  const keys = ["0.0", "0.1", "1.0"];
  for (const [i, block] of blocks.entries()) {
    const face = faces[i]!;
    assert.equal(block.groups![0]!.count.name, `${face}.pads`);
    assert.equal(block.groups![0]!.sections![0]!.count.name, `${face}.rows`);
    const expanded = AutoMovieCompiler.expandGarmentGroups(block);
    assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
    const ports: AutoMovieArchetypeGarment.IBlock["ports"] = expanded.value.ports!;
    assert.deepEqual(Object.keys(ports).sort(), keys.map((key) => `top.${key}`));
    for (const key of keys) {
      const port: AutoMovieArchetypeGarment.IPort = ports[`top.${key}`]!;
      assert.deepEqual(port.runs.map(({ piece, run }) => [piece, run]),
        [[`${face}.pad.${key}`, `${face}.top`]]);
    }
  }
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "pair", density: 0.2, parts: blocks }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id),
    faces.flatMap((face) => keys.map((key) => `${face}.pad.${key}`)));
  for (const face of faces)
    for (const [key, area] of [["0.0", 0.04], ["0.1", 0.02], ["1.0", 0.04]] as const) {
      const outline = cut.value.outlines.find((o) => o.panel === `${face}.pad.${key}`);
      assert.ok(outline && nclose(outline.grossArea, area, 1e-10), `${face}.${key}`);
      const place: IAutoMovieGarmentCut.IPlacement = cut.value.placements[outline.panel]!;
      assert.equal(place.around, key === "1.0" ? "support.1" : "support.0");
      assert.equal(place.within, true);
      assert.deepEqual(place.pivot, { x: 0.05, y: 0.1 });
      assert.deepEqual(place.translation, { x: key === "0.1" ? 0.25 : 0, y: 0, z: 0.02 });
    }
  assert.deepEqual(cut.value.topology!.rims.map(({ names }) => names[0]).sort(),
    faces.flatMap((face) => keys.map((_, index) => `${face}.rim.${index}`)).sort());
});

it("keeps reversed ports in the block and reports a fractional row count in an unused section", () => {
  const patch = AutoMovieArchetypeGarment.strip({ ...square, id: "pad.{i}" });
  const opposite = AutoMovieArchetypeGarment.strip({ ...square, id: "pad.{i.reverse}" });
  const block = AutoMovieArchetypeGarment.block({
    id: "bib", part: {
      groups: [{
        index: "i", first: 1,
        count: { name: "pads", value: 2, least: 1, reason: "one pad per side" },
        sections: [{
          count: { name: "rows", value: 2, least: 1, reason: "rows of pads" },
          each: [{ pieces: patch.pieces, ports: { "opposite.{i}": opposite.ports.top! } }],
        }, {
          count: { name: "spares", value: 1.5, least: 0, reason: "whole rows of spares" },
          each: [{ pieces: patch.pieces }],
        }],
      }],
    },
  });
  const result = AutoMovieCompiler.expandGarmentGroups(block);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    [["range", ["bib", "spares"], 1.5]]);
  assert.deepEqual(result.value!.pieces!.map(({ id }) => id), ["bib.pad.1", "bib.pad.2"]);
  for (const [key, panel] of [["opposite.1", "bib.pad.2"], ["opposite.2", "bib.pad.1"]] as const) {
    const port: AutoMovieArchetypeGarment.IPort = result.value!.ports![key]!;
    assert.deepEqual(port.runs.map(({ piece, run }) => [piece, run]), [[panel, "bib.top"]]);
    assert.deepEqual(port.spans.map(({ panel, edge }) => [panel, edge]), [[panel, "bib.top"]]);
  }
});

it("scopes both sides of a ratio, chart factors and plate corners while preserving an external tape", () => {
  const strap = AutoMovieArchetypeGarment.strip({
    ...square, width: "width",
    free: { top: "rim", bottom: "rim", left: "rim", right: "rim" },
    placement: { translation: {
      x: { at: 0, plus: { width: "factor" } },
      y: { at: 0, of: [{ measure: "y", from: { x: 0, y: 0 }, to: { x: 0, y: 0.2 }, times: "factor" }] },
      z: 0,
    } },
  }, ["top"]);
  const part = (divisor: number): AutoMovieArchetypeGarment.IPart => ({
    ...strap,
    figures: [
      { id: "tape", value: "body" },
      { id: "count", value: divisor },
      { id: "width", value: { type: "quotient", numerator: "tape", denominator: "count" } },
      { id: "factor", value: { type: "quotient", numerator: 1, denominator: "count" } },
      { id: "edge", value: { type: "product", values: [0.1, "width"] } },
      { id: "offset", value: 0.002 },
    ],
    sites: [{ type: "ledge", id: "stop", at: { type: "run", piece: "blank", run: "right" } }],
    solids: [{
      id: "tab", site: "stop", density: 1000, offset: { z: "offset" },
      shape: { type: "extrusion", depth: 0.004, outer: [
        { x: 0, y: 0 }, { x: "edge", y: 0 }, { x: "edge", y: 0.01 }, { x: 0, y: 0.01 },
      ] },
    }],
  });
  const draft = AutoMovieArchetypeGarment.draft(undefined, {
    id: "pair", density: 0.2, parts: [
      { figures: [{ id: "body", value: 0.4 }] },
      { id: "wide", part: part(2) }, { id: "narrow", part: part(4) },
    ],
  });
  const restored: typeof draft = JSON.parse(JSON.stringify(draft));
  const cut = cutGarment(restored);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const sewn: IAutoMovieGarmentCut = cut.value;
  for (const [id, width, x, y, mass] of [
    ["wide", 0.2, 0.1, 0.1, 0.0008], ["narrow", 0.1, 0.025, 0.05, 0.0004],
  ] as const) {
    const panel: IAutoMovieGarmentCut["pattern"]["panels"][number] = sewn.pattern.panels.find((p) => p.id === `${id}.blank`)!;
    const rim = panel.edges.find((edge) => edge.id === `${id}.top`)!.points;
    assert.equal(rim.length, 3);
    assert.ok(nclose(rim[1]!.x, width / 2, 1e-12));
    const place = sewn.placements[panel.id]!;
    assert.ok(nclose(place.translation.x, x, 1e-12));
    assert.ok(nclose(place.translation.y, y, 1e-12));
    const tab: IAutoMovieGarmentCut.ISolid = sewn.solids!.find((solid) => solid.id === `${id}.tab`)!;
    assert.equal(tab.site, `${id}.stop`);
    assert.ok(nclose(tab.mass, mass, 1e-10));
    assert.ok(tab.line.every((end) => nclose(end.z, 0.002, 1e-10)));
  }
});

it("fits a local run to an external port and carries conditional references through the cut", () => {
  const host = AutoMovieArchetypeGarment.strip({ ...square, id: "host", free: { bottom: "base", left: "side", right: "side" } });
  const x = { at: 0, plus: { width: 1 } };
  const tab = AutoMovieArchetypeGarment.panel({
    id: "tab", grain: { x: 1, y: 0 },
    runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
      { id: "right", from: { x, y: 0 }, allowance: 0, opening: "side" },
      { id: "tip", from: { x, y: 0.08 }, allowance: 0, opening: "tip" },
      { id: "left", from: { x: 0, y: 0.08 }, allowance: 0, opening: "side" },
    ],
  });
  const when = { figure: "depth", positive: true };
  const block = AutoMovieArchetypeGarment.block({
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
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "flap", density: 0.2, parts: [host, block,
      AutoMovieArchetypeGarment.join({ id: "base", a: block.ports.host!, b: block.ports["waist.frontLeft"]! })],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.ok(nclose(cut.value.solution["flap.width"]!, 0.2, 1e-9));
  assert.equal(cut.value.topology!.rims.length, 1);
  assert.equal(cut.value.topology!.sites![0]!.id, "flap.edge");
  assert.equal(cut.value.topology!.finishes![0]!.opening, "flap.tip");
});

it("sews scoped halves of a two-colour pennant, including an external overlay", () => {
  const half = AutoMovieArchetypeGarment.strip({ ...square, free: { top: "rim", bottom: "hem", left: "edge" } });
  const a = AutoMovieArchetypeGarment.block({ id: "red", part: half });
  const b = AutoMovieArchetypeGarment.block({ id: "blue", part: half });
  const loop = AutoMovieArchetypeGarment.strap({ id: "loop", width: 0.02, length: 0.08, allowance: 0, free: { top: "tip" } });
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "pennant", density: 0.2, parts: [
      a, b, AutoMovieArchetypeGarment.join({ id: "centre", a: a.ports.right!, b: b.ports.right! }),
      loop, AutoMovieArchetypeGarment.overlay({ id: "mount", port: loop.ports.bottom!,
        onto: { piece: "red.blank", points: [{ x: 0.06, y: 0.1 }, { x: 0.08, y: 0.1 }] } }),
      { holds: [{ opening: "red.rim" }] },
    ],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const { outlines, topology } = cut.value;
  assert.deepEqual(outlines.map((o) => o.panel), ["red.blank", "blue.blank", "loop"]);
  assert.ok(nclose(outlines[1]!.cutArea, 0.0441, 1e-10));
  assert.equal(topology!.seams.length, 1);
  assert.ok(topology);
  assert.equal(topology.overlays!.length, 1);
  const { above, below } = topology.overlays![0]!;
  assert.ok(above.length >= 2);
  assert.equal(above.length, below.length);
  for (const [i, draw] of above.entries()) {
    const support = below[i]!;
    assert.equal(topology.panels[draw], "loop");
    assert.equal(topology.panels[support], "red.blank");
    assert.notEqual(topology.particles[draw], topology.particles[support]);
    assert.ok(nclose(topology.flat[draw]!.y, 0, 1e-10));
    assert.ok(nclose(topology.flat[support]!.y, 0.1, 1e-10));
  }
  const mount = below.map((draw) => topology.flat[draw]!.x);
  assert.ok(nclose(Math.min(...mount), 0.06, 1e-10));
  assert.ok(nclose(Math.max(...mount), 0.08, 1e-10));
  assert.ok(topology.rims.some((rim) => rim.names.includes("tip")));
  assert.ok(topology!.rims.some((rim) => rim.names.includes("blue.hem")));
  assert.equal(cut.value.holds[0]!.opening, "red.rim");
});

it("pairs matching notches across blocks independently on each seam", () => {
  function panel(id: string, at: number, left: string): AutoMovieArchetypeGarment.IBlock {
    return AutoMovieArchetypeGarment.block({
      id,
      part: AutoMovieArchetypeGarment.panel({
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
  const cut = (blue: AutoMovieArchetypeGarment.IBlock) => cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "sleeve", density: 0.2, parts: [
      red, blue,
      AutoMovieArchetypeGarment.join({ id: "front", a: red.ports.right!, b: blue.ports.left! }),
      AutoMovieArchetypeGarment.join({ id: "back", a: blue.ports.right!, b: red.ports.left! }),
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

it("keeps the full girth and a bend on each face of both tube ends without a fine mesh", () => {
  for (const spacing of [undefined, 0.15]) {
    const front = { translation: { x: 0, y: 0, z: 0.04 } };
    const back = { translation: { x: 0, y: 0, z: -0.04 }, turn: { y: 180 } };
    const tube = AutoMovieArchetypeGarment.tube({ ...square, id: "neck", top: "mouth", bottom: "base", front, back });
    const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "cuff", density: 0.2, parts: [tube], spacing }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, placements } = cut.value;
    assert.ok(topology);
    assert.equal(topology.rims.length, 2);
    assert.equal(placements["neck.front"]!.translation.z, 0.04);
    assert.equal(placements["neck.back"]!.translation.z, -0.04);
    assert.equal(placements["neck.back"]!.turn.y, 180);
    for (const name of ["mouth", "base"]) {
      const rim = topology.rims.find((r) => r.names.every((id) => id === name));
      assert.ok(rim && new Set(rim.particles).size >= 4, JSON.stringify({ spacing, name, rim }));
      assertGarmentGirth(cut.value, name, 0.2);
    }
  }
});

it("keeps the ridge and valley on the drawn lines and refuses an impossible turn", () => {
  const sheet = AutoMovieArchetypeGarment.strip({ ...square, free: { top: "top", bottom: "bottom", left: "side", right: "side" } });
  const line = (x: number) => [{ x, y: 0 }, { x, y: 0.2 }];
  const pleated = (angle: number) => cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "fan", density: 0.2, spacing: 0.04, parts: [
      sheet, AutoMovieArchetypeGarment.pleat({ id: "fan", piece: "blank", ridge: line(0.05), valley: line(0.15), angle }),
    ],
  }));
  const cut = pleated(75);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const topology = cut.value.topology!;
  assert.deepEqual(topology.folds!.map(({ id, degrees }) => [id, degrees]), [
    ["fan.ridge", -75], ["fan.valley", 75],
  ]);
  for (const [i, fold] of topology.folds!.entries()) {
    assert.ok(fold.edges.length > 0);
    for (const draw of fold.edges.flat())
      assert.ok(nclose(topology.flat[draw]!.x, i === 0 ? 0.05 : 0.15, 1e-10));
  }
  const scoped = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "fanPair", density: 0.2, spacing: 0.04,
    parts: [45, 120].map((angle, i) => AutoMovieArchetypeGarment.block({
      id: i === 0 ? "narrow" : "wide",
      part: {
        ...AutoMovieArchetypeGarment.pleat({ id: "fan", piece: "blank", ridge: line(0.05), valley: line(0.15), angle }),
        pieces: sheet.pieces,
      },
    })),
  }));
  assert.ok(scoped.success, scoped.success ? "" : JSON.stringify(scoped.errors));
  assert.deepEqual(scoped.value.topology!.folds!.map(({ id, degrees }) => [id, degrees]), [
    ["narrow.fan.ridge", -45], ["narrow.fan.valley", 45],
    ["wide.fan.ridge", -120], ["wide.fan.valley", 120],
  ]);
  for (const angle of [0, 181]) {
    const invalid = pleated(angle);
    assert.ok(!invalid.success && invalid.errors.some(({ path }) => path.includes("fan.angle")));
  }
});

it("closes a dart, presses a pleat and leaves both ends of a tube open", () => {
  const sheet = AutoMovieArchetypeGarment.strip({ ...square, free: { top: "top", bottom: "bottom", left: "edge", right: "edge" } });
  const wedge = AutoMovieArchetypeGarment.dart({ piece: sheet.pieces[0]!, run: "top", at: 0.05, depth: 0.06, intake: 0.02 });
  const line = (x: number) => [{ x, y: 0 }, { x, y: 0.2 }];
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "bellows", density: 0.2, spacing: 0.04, parts: [
      wedge,
      AutoMovieArchetypeGarment.pleat({ id: "flute", piece: "blank", ridge: line(0.04), valley: line(0.08) }),
      AutoMovieArchetypeGarment.tube({ ...square, id: "neck", top: "mouth", bottom: "base" }),
    ],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const surface = cut.value.topology!;
  assert.equal(surface.rims.length, 3);
  assert.equal(surface.seams.length, 3);
  assert.ok(surface.folds!.every((fold) => fold.edges.length > 0));
  assert.deepEqual(surface.folds!.map((f) => f.degrees), [-180, 180]);
  const dart = cut.value.pattern.panels[0]!.darts![0]!;
  assert.equal(dart.edge, "top");
  assert.ok(nclose(dart.from, 0.2, 1e-10));
  assert.ok(nclose(dart.to, 0.3, 1e-10));
  assert.ok(nclose(dart.apex.x, 0.15, 1e-10));
  assert.ok(nclose(dart.apex.y, 0.14, 1e-10));
  assertGarmentGirth(cut.value, "mouth", 0.2);
  assertGarmentGirth(cut.value, "base", 0.2);
});

it("keeps all four asymmetric arcs and external names when reusing a component", () => {
  const compiler = new AutoMovieCompilerModel();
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
      const waist = compiler.product(dressing, { type: "section", name: "waist" });
      assert.ok(waist.success, waist.success ? "" : JSON.stringify(waist.errors));
      assert.equal(new Set(AutoMovieArchetypeGarment.QUARTERS.map((key) => waist.value[key])).size, 4);
      const parts = AutoMovieArchetypeGarment.QUARTERS.map((arc): AutoMovieArchetypeGarment.IComponent => {
        const x = { at: 0, plus: { width: 1 } };
        const chart = AutoMovieArchetypeGarment.panel({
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
      const cut = compiler.product(AutoMovieArchetypeGarment.draft(undefined, { id: "tabs", density: 0.2, parts }), { type: "cut", dressing });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      for (const [i, arc] of AutoMovieArchetypeGarment.QUARTERS.entries()) {
        assert.ok(nclose(cut.value.outlines[i]!.grossArea, (waist.value[arc] + 0.01) / 10, 1e-10));
        assert.equal(cut.value.placements[`${arc}.quarter`]!.around, "waist");
      }
    }
  } finally {
    compiler.close();
  }
});

it("reports the scoped bad measurement and rejects unequal seam lengths", () => {
  const a = AutoMovieArchetypeGarment.strip({ ...square, id: "a", free: { bottom: "edge", left: "edge", top: "edge" } });
  const b = AutoMovieArchetypeGarment.strip({ ...square, id: "b", length: 0.3, free: { bottom: "edge", left: "edge", top: "edge" } });
  const mismatch = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "bad", density: 0.2,
    parts: [a, b, AutoMovieArchetypeGarment.join({ id: "side", a: a.ports.right!, b: b.ports.right! })] }));
  assert.ok(!mismatch.success && mismatch.errors.some((e) => e.path.includes("seams")));
  const bad = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "bad", density: 0.2,
    parts: [{ id: "left", part: AutoMovieArchetypeGarment.strip({ ...square, width: -0.1 }) }] }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("left.blank.width")));
});
