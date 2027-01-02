import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompiler, AutoMovieCompilerModel } from "@automovie/compiler";

import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { draftGarmentForTest } from "../../internal/test/archetypes/draftGarmentForTest";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentClosure } from "./AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeGarmentMeasure } from "./AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "./AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";

const square = { id: "blank", width: 0.2, length: 0.2, allowance: 0.005 };

it("keeps section ports on each block while assembling two rows of patches", () => {
  const rim = "rim.{i}";
  const column = (width: number) => {
    const patch = AutoMovieArchetypeGarmentPiece.strip({
      ...square,
      width,
      id: "pad.{i.row}.{i.column}",
      free: { left: rim, right: rim, top: rim, bottom: rim },
    });
    const pin = "pin.{i.row}.{i.column}";
    return {
      pieces: [{
        ...patch.pieces[0]!,
        points: [{ type: "point" as const, id: pin, x: 0.05, y: 0.1 }],
        placement: {
          around: "support.{i.row}",
          within: true as const,
          pivot: pin,
          translation: { x: { at: 0, plus: { step: "{i.column}" } }, y: 0, z: 0.02 },
        },
      }],
      ports: { "top.{i.row}.{i.column}": patch.ports.top! },
    };
  };
  const part: AutoMovieArchetypeGarmentPiece.IPart = {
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
  const blocks = faces.map((id) => AutoMovieArchetypeGarmentPiece.block({ id, part }));
  const keys = ["0.0", "0.1", "1.0"];
  for (const [i, block] of blocks.entries()) {
    const face = faces[i]!;
    assert.equal(block.groups![0]!.count.name, `${face}.pads`);
    assert.equal(block.groups![0]!.sections![0]!.count.name, `${face}.rows`);
    const expanded = AutoMovieCompiler.expandGarmentGroups(block);
    assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
    const ports: AutoMovieArchetypeGarmentPiece.IBlock["ports"] = expanded.value.ports!;
    assert.deepEqual(Object.keys(ports).sort(), keys.map((key) => `top.${key}`));
    for (const key of keys) {
      const port: AutoMovieArchetypeGarmentPiece.IPort = ports[`top.${key}`]!;
      assert.deepEqual(
        port.runs.map(({ piece, run }) => [piece, run]),
        [[`${face}.pad.${key}`, `${face}.top`]],
      );
    }
  }
  const cut = cutGarment(draftGarmentForTest("pair", 0.2, blocks));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.pattern.panels.map(({ id }) => id),
    faces.flatMap((face) => keys.map((key) => `${face}.pad.${key}`)),
  );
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
  assert.deepEqual(
    cut.value.topology!.rims.map(({ names }) => names[0]).sort(),
    faces.flatMap((face) => keys.map((_, index) => `${face}.rim.${index}`)).sort(),
  );
});

it("keeps reversed ports in the block and reports a fractional row count in an unused section", () => {
  const patch = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "pad.{i}" });
  const opposite = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "pad.{i.reverse}" });
  const block = AutoMovieArchetypeGarmentPiece.block({
    id: "bib",
    part: {
      groups: [{
        index: "i",
        first: 1,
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
  assert.deepEqual(
    result.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    [["range", ["bib", "spares"], 1.5]],
  );
  assert.deepEqual(
    result.value!.pieces!.map(({ id }) => id),
    ["bib.pad.1", "bib.pad.2"],
  );
  for (const [key, panel] of [["opposite.1", "bib.pad.2"], ["opposite.2", "bib.pad.1"]] as const) {
    const port: AutoMovieArchetypeGarmentPiece.IPort = result.value!.ports![key]!;
    assert.deepEqual(
      port.runs.map(({ piece, run }) => [piece, run]),
      [[panel, "bib.top"]],
    );
    assert.deepEqual(
      port.spans.map(({ panel, edge }) => [panel, edge]),
      [[panel, "bib.top"]],
    );
  }
});

it("scopes both sides of a ratio, chart factors and plate corners while preserving an external tape", () => {
  const strap = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    width: "width",
    free: { top: "rim", bottom: "rim", left: "rim", right: "rim" },
    placement: {
      translation: {
        x: { at: 0, plus: { width: "factor" } },
        y: {
          at: 0,
          of: [{ measure: "y", from: { x: 0, y: 0 }, to: { x: 0, y: 0.2 }, times: "factor" }],
        },
        z: 0,
      },
    },
  }, ["top"]);
  const part = (divisor: number): AutoMovieArchetypeGarmentPiece.IPart => ({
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
      id: "tab",
      site: "stop",
      density: 1000,
      offset: { z: "offset" },
      shape: {
        type: "extrusion",
        depth: 0.004,
        outer: [
          { x: 0, y: 0 },
          { x: "edge", y: 0 },
          { x: "edge", y: 0.01 },
          { x: 0, y: 0.01 },
        ],
      },
    }],
  });
  const draft = draftGarmentForTest("pair", 0.2, [
    { figures: [{ id: "body", value: 0.4 }] },
    AutoMovieArchetypeGarmentPiece.block({ id: "wide", part: part(2) }),
    AutoMovieArchetypeGarmentPiece.block({ id: "narrow", part: part(4) }),
  ]);
  const restored: typeof draft = JSON.parse(JSON.stringify(draft));
  const cut = cutGarment(restored);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const sewn: IAutoMovieGarmentCut = cut.value;
  for (const [id, width, x, y, mass] of [
    ["wide", 0.2, 0.1, 0.1, 0.0008],
    ["narrow", 0.1, 0.025, 0.05, 0.0004],
  ] as const) {
    const panel: IAutoMovieGarmentCut["pattern"]["panels"][number] =
      sewn.pattern.panels.find((p) => p.id === `${id}.blank`)!;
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
  const host = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "host",
    free: { bottom: "base", left: "side", right: "side" },
  });
  const x = { at: 0, plus: { width: 1 } };
  const tab = AutoMovieArchetypeGarmentPiece.panel({
    id: "tab",
    grain: { x: 1, y: 0 },
    runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
      { id: "right", from: { x, y: 0 }, allowance: 0, opening: "side" },
      { id: "tip", from: { x, y: 0.08 }, allowance: 0, opening: "tip" },
      { id: "left", from: { x: 0, y: 0.08 }, allowance: 0, opening: "side" },
    ],
  });
  const when = { figure: "depth", positive: true };
  const block = AutoMovieArchetypeGarmentPiece.block({
    id: "flap",
    ports: { "waist.frontLeft": tab.ports.base!, host: host.ports.top! },
    part: {
      ...tab,
      figures: [{ id: "depth", value: 0.08 }],
      unknowns: [{ id: "width", from: "depth", below: 0.5 }],
      solve: [{
        when,
        unknowns: ["width"],
        lengths: [{ runs: tab.ports.base!.runs, equals: { runs: host.ports.top!.runs } }],
      }],
      sites: [{ type: "ledge", id: "edge", when, at: { type: "run", piece: "tab", run: "tip" } }],
      finishes: [{ opening: "tip", plies: 2 }],
      passages: [{ opening: "tip", girth: 0.18 }],
      limits: [{ path: "width", when, value: x, above: "depth", reason: "wide tab" }],
    },
  });
  const cut = cutGarment(draftGarmentForTest("flap", 0.2, [
    host,
    block,
    AutoMovieArchetypeGarmentSeam.join({
      id: "base",
      a: block.ports.host!,
      b: block.ports["waist.frontLeft"]!,
    }),
  ]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.ok(nclose(cut.value.solution["flap.width"]!, 0.2, 1e-9));
  assert.equal(cut.value.topology!.rims.length, 1);
  assert.equal(cut.value.topology!.sites![0]!.id, "flap.edge");
  assert.equal(cut.value.topology!.finishes![0]!.opening, "flap.tip");
});

it("sews scoped halves of a two-colour pennant, including an external overlay", () => {
  const half = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    free: { top: "rim", bottom: "hem", left: "edge" },
  });
  const a = AutoMovieArchetypeGarmentPiece.block({ id: "red", part: half });
  const b = AutoMovieArchetypeGarmentPiece.block({ id: "blue", part: half });
  const loop = AutoMovieArchetypeGarmentPiece.strap({
    id: "loop",
    width: 0.02,
    length: 0.08,
    allowance: 0,
    free: { top: "tip" },
  });
  const cut = cutGarment(draftGarmentForTest("pennant", 0.2, [
    a,
    b,
    AutoMovieArchetypeGarmentSeam.join({ id: "centre", a: a.ports.right!, b: b.ports.right! }),
    loop,
    AutoMovieArchetypeGarmentSeam.overlay({
      id: "mount",
      port: loop.ports.bottom!,
      onto: { piece: "red.blank", points: [{ x: 0.06, y: 0.1 }, { x: 0.08, y: 0.1 }] },
    }),
    { holds: [{ opening: "red.rim" }] },
  ]));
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
  function panel(id: string, at: number, left: string): AutoMovieArchetypeGarmentPiece.IBlock {
    return AutoMovieArchetypeGarmentPiece.block({
      id,
      part: AutoMovieArchetypeGarmentPiece.panel({
        id: "panel",
        grain: { x: 0, y: 1 },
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
  const cut = (blue: AutoMovieArchetypeGarmentPiece.IBlock) => cutGarment(draftGarmentForTest("sleeve", 0.2, [
    red,
    blue,
    AutoMovieArchetypeGarmentSeam.join({ id: "front", a: red.ports.right!, b: blue.ports.left! }),
    AutoMovieArchetypeGarmentSeam.join({ id: "back", a: blue.ports.right!, b: red.ports.left! }),
  ]));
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
    const tube = AutoMovieArchetypeGarmentPiece.tube({
      ...square,
      id: "neck",
      top: "mouth",
      bottom: "base",
      front,
      back,
    });
    const cut = cutGarment(draftGarmentForTest("cuff", 0.2, [tube], { spacing }));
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
  const sheet = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    free: { top: "top", bottom: "bottom", left: "side", right: "side" },
  });
  const line = (x: number) => [{ x, y: 0 }, { x, y: 0.2 }];
  const pleated = (angle: number) => cutGarment(draftGarmentForTest("fan", 0.2, [
    sheet,
    AutoMovieArchetypeGarmentPiece.pleat({ id: "fan", piece: "blank", ridge: line(0.05), valley: line(0.15), angle }),
  ], { spacing: 0.04 }));
  const cut = pleated(75);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const topology = cut.value.topology!;
  assert.deepEqual(
    topology.folds!.map(({ id, degrees }) => [id, degrees]),
    [["fan.ridge", -75], ["fan.valley", 75]],
  );
  for (const [i, fold] of topology.folds!.entries()) {
    assert.ok(fold.edges.length > 0);
    for (const draw of fold.edges.flat())
      assert.ok(nclose(topology.flat[draw]!.x, i === 0 ? 0.05 : 0.15, 1e-10));
  }
  const scoped = cutGarment(draftGarmentForTest("fanPair", 0.2, [45, 120].map((angle, i) =>
    AutoMovieArchetypeGarmentPiece.block({
      id: i === 0 ? "narrow" : "wide",
      part: {
        ...AutoMovieArchetypeGarmentPiece.pleat({ id: "fan", piece: "blank", ridge: line(0.05), valley: line(0.15), angle }),
        pieces: sheet.pieces,
      },
    })
  ), { spacing: 0.04 }));
  assert.ok(scoped.success, scoped.success ? "" : JSON.stringify(scoped.errors));
  assert.deepEqual(
    scoped.value.topology!.folds!.map(({ id, degrees }) => [id, degrees]),
    [
      ["narrow.fan.ridge", -45],
      ["narrow.fan.valley", 45],
      ["wide.fan.ridge", -120],
      ["wide.fan.valley", 120],
    ],
  );
  for (const angle of [0, 181]) {
    const invalid = pleated(angle);
    assert.ok(!invalid.success && invalid.errors.some(({ path }) => path.includes("fan.angle")));
  }
});

it("closes a dart, presses a pleat and leaves both ends of a tube open", () => {
  const sheet = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    free: { top: "top", bottom: "bottom", left: "edge", right: "edge" },
  });
  const wedge = AutoMovieArchetypeGarmentPiece.dart({
    piece: sheet.pieces[0]!,
    run: "top",
    at: 0.05,
    depth: 0.06,
    intake: 0.02,
  });
  const line = (x: number) => [{ x, y: 0 }, { x, y: 0.2 }];
  const cut = cutGarment(draftGarmentForTest("bellows", 0.2, [
    wedge,
    AutoMovieArchetypeGarmentPiece.pleat({ id: "flute", piece: "blank", ridge: line(0.04), valley: line(0.08) }),
    AutoMovieArchetypeGarmentPiece.tube({ ...square, id: "neck", top: "mouth", bottom: "base" }),
  ], { spacing: 0.04 }));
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

it("adds inside darts and explicit openings to a piece", () => {
  const sheet = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "sheet",
    free: { top: "top", bottom: "bottom", left: "side", right: "side" },
  });
  const dart = AutoMovieArchetypeGarmentPiece.innerDart({
    piece: sheet.pieces[0]!,
    id: "waist",
    from: { x: 0.1, y: 0.08 },
    to: { x: 0.1, y: 0.12 },
    legs: [{ through: [{ x: 0.08, y: 0.1 }] }, { through: [{ x: 0.12, y: 0.1 }] }],
  });
  const cut = cutGarment(draftGarmentForTest("darted", 0.2, [dart]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.pattern.panels[0]!.innerDarts!.map(({ id }) => id), ["waist"]);
  assert.deepEqual(cut.value.topology!.seams.map(({ id }) => id), ["sheet.dart.waist"]);
  const invalid = cutGarment(draftGarmentForTest("bad", 0.2, [
    AutoMovieArchetypeGarmentPiece.innerDart({
      piece: sheet.pieces[0]!,
      id: "waist",
      from: { x: 0.1, y: 0.08 },
      to: { x: 0.1, y: 0.3 },
      legs: [{ through: [{ x: 0.08, y: 0.1 }] }, { through: [{ x: 0.12, y: 0.1 }] }],
    }),
  ]));
  assert.ok(!invalid.success && invalid.errors.some(({ reason }) => reason.includes("does not lie on the cloth")));
  const slot = AutoMovieArchetypeGarmentPiece.opening({
    piece: sheet.pieces[0]!,
    id: "slot",
    from: { x: 0.06, y: 0.1 },
    to: { x: 0.14, y: 0.1 },
    legs: [
      { id: "slot.upper", allowance: 0.002, opening: "slot" },
      {
        id: "slot.lower",
        allowance: 0.002,
        opening: "slot",
        through: [{ x: 0.1, y: 0.095 }],
      },
    ],
  });
  assert.ok("slot.upper" in slot.ports && "slot.lower" in slot.ports);
  const slotted = cutGarment(draftGarmentForTest("slotted", 0.2, [slot]));
  assert.ok(slotted.success, slotted.success ? "" : JSON.stringify(slotted.errors));
  const opening = slotted.value.pattern.panels[0]!.openings![0]!;
  assert.equal(opening.id, "slot");
  assert.deepEqual(opening.lips.map((lip) => lip.id).sort(), ["slot.lower", "slot.upper"]);
  assert.ok(slotted.value.topology!.rims.some(({ names }) => names.includes("slot")));
  const badOpening = cutGarment(draftGarmentForTest("bad", 0.2, [
    AutoMovieArchetypeGarmentPiece.opening({
      piece: sheet.pieces[0]!,
      id: "slot",
      mouth: [{ x: 0.06, y: 0.1 }, { x: 0.14, y: 0.1 }],
      allowance: -0.002,
      gap: 0.02,
    }),
  ]));
  assert.ok(!badOpening.success && badOpening.errors.some(({ reason }) => reason.includes("Negative allowance")));
});

it("hangs a pocket bag behind a symbolic slit and reports a missing upper lip", () => {
  const front = AutoMovieArchetypeGarmentPiece.panel({
    id: "front",
    grain: { x: 0, y: 1 },
    runs: [
      { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: 0.2, y: 0 }, allowance: 0, opening: "side" },
      { id: "top", from: { x: 0.2, y: 0.2 }, allowance: 0, opening: "neck" },
      { id: "left", from: { x: 0, y: 0.2 }, allowance: 0, opening: "side" },
    ],
  });
  const pocket: AutoMovieArchetypeGarmentPiece.IPocket = {
    id: "pocket",
    mouth: [{ x: 0.14, y: 0.13 }, { x: 0.06, y: 0.13 }],
    corners: [{ x: 0.06, y: 0.04 }, { x: 0.14, y: 0.04 }],
    depth: 0.09,
    allowance: 0.005,
    gap: 0.02,
    plies: 2,
    stand: 0.001,
  };
  const opened = AutoMovieArchetypeGarmentPiece.opening({
    piece: front.pieces[0]!,
    id: pocket.id,
    mouth: pocket.mouth,
    allowance: pocket.allowance,
    gap: pocket.gap,
  });
  const bag = AutoMovieArchetypeGarmentPiece.pocket({ panel: opened.pieces[0]!, pocket });
  assert.equal(bag.pieces.length, 1);
  assert.equal(bag.pieces[0]!.id, "pocket.bag");
  const cut = cutGarment(draftGarmentForTest("garment", 0.2, [opened, bag]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id), ["front", "pocket.bag"]);
  const opening = cut.value.pattern.panels[0]!.openings![0]!;
  assert.equal(opening.id, "pocket");
  assert.deepEqual(opening.lips.map(({ id }) => id).sort(), ["pocket.lower", "pocket.upper"]);
  assert.ok(cut.value.overlays.some(({ id, side }) => id === "pocket.bag" && side === "inner"));
  assert.ok(cut.value.seams.some(({ id }) => id === "pocket.hang"));
  assert.deepEqual(cut.value.topology!.finishes, [{ opening: "pocket", plies: 2 }]);
  const site = cut.value.sites.find(({ id }) => id === "pocket")!;
  assert.equal(site.type, "socket");
  assert.equal(site.depth, 0.09);
  assert.ok(cut.value.topology!.rims.some(({ names }) => names.includes("pocket")));
  const missing = AutoMovieArchetypeGarmentPiece.pocket({ panel: front.pieces[0]!, pocket });
  const bad = cutGarment(draftGarmentForTest("bad", 0.2, [front, missing]));
  assert.ok(!bad.success && bad.errors.some(({ path }) => path.includes("seams")));
});

describe("trapezoid blocks", () => {
  const block: AutoMovieArchetypeGarmentPiece.ITrapezoid = {
    id: "front",
    waist: 0.336,
    ease: 0.008,
    length: 0.5,
    hem: 0.588,
    allowance: 0,
    grain: { x: 0, y: 1 },
    dart: { intake: 0.044, depth: 0.1 },
  };

  it("cuts one block's eased waist, dart intake, hem, length and gross area", () => {
    const result = cutGarment(draftGarmentForTest("blocks", null, [AutoMovieArchetypeGarmentPiece.trapezoid(block)]));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const cut = result.value;
    assert.equal(cut.pattern.panels.length, 1);
    const panel = cut.pattern.panels[0]!;
    assert.equal(panel.id, "front");
    const width: number = block.waist as number + block.ease + block.dart!.intake;
    assert.ok(nclose(cut.solution["front.width"]!, width, 1e-12));
    assert.ok(nclose(cut.outlines[0]!.grossArea, ((block.hem + width) / 2) * block.length, 1e-9));
    assert.equal(cut.pattern.panels[0]!.darts?.length, 1);
    assert.ok(nclose(panel.darts![0]!.apex.y, block.length - block.dart!.depth, 1e-12));
  });

  it("adds the cut allowance outside the stitch line", () => {
    const width: number = block.waist as number + block.ease;
    const cut = cutGarment(draftGarmentForTest("blocks", null, [
      AutoMovieArchetypeGarmentPiece.trapezoid({ ...block, hem: width, dart: undefined, allowance: 0.01 }),
    ]));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    const expectedWidth: number = width + 2 * 0.01;
    const expectedHeight: number = block.length + 2 * 0.01;
    assert.ok(nclose(cut.value.outlines[0]!.cutArea, expectedWidth * expectedHeight, 1e-9));
    assert.ok(cut.value.outlines[0]!.cutArea > cut.value.outlines[0]!.grossArea);
  });

  it("keeps grain, ease, dart legs and stitch lines local to each block in either order", () => {
    const back = {
      ...block,
      id: "back",
      waist: 0.32,
      ease: -0.02,
      length: 0.42,
      hem: 0.46,
      grain: { x: 0.6, y: 0.8 },
      allowance: 0.012,
      dart: undefined,
    };
    for (const blocks of [[block, back], [back, block]]) {
      const cut = cutGarment(draftGarmentForTest("blocks", null, blocks.map((one) => AutoMovieArchetypeGarmentPiece.trapezoid(one))));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id), blocks.map(({ id }) => id));
      for (const one of blocks) {
        const panel: IAutoMovieGarmentCut["pattern"]["panels"][number] =
          cut.value.pattern.panels.find(({ id }) => id === one.id)!;
        assert.deepEqual(panel.grain, one.grain);
        for (const edge of panel.edges) assert.equal(edge.allowance, one.allowance);
        for (const [id, span, y] of [
          ["hem", one.hem, 0],
          ["waist", one.id === "front" ? 0.388 : 0.3, one.length],
        ] as const) {
          const points = panel.edges.find((edge) => edge.id === id)!.points;
          const half = (id === "hem" ? -span : span) / 2;
          assert.ok(nclose(points[0]!.x, half, 1e-12));
          assert.ok(nclose(points.at(-1)!.x, -half, 1e-12));
          assert.ok(points.every((point) => nclose(point.y, y, 1e-12)));
        }
        if (one.dart === undefined) assert.equal(panel.darts?.length ?? 0, 0);
        else {
          const dart = panel.darts![0]!;
          assert.equal(dart.edge, "waist");
          assert.ok(nclose(dart.from * 0.388, 0.172, 1e-12));
          assert.ok(nclose(dart.to * 0.388, 0.216, 1e-12));
          assert.ok(nclose(dart.apex.x, 0, 1e-12));
          assert.ok(nclose(dart.apex.y, 0.4, 1e-12));
          const waist = panel.edges.find(({ id }) => id === dart.edge)!.points;
          const span = Math.abs(waist[0]!.x - waist.at(-1)!.x);
          assert.ok(nclose(span * (1 - (dart.to - dart.from)), 0.344, 1e-12));
        }
      }
    }
  });

  it("refuses a referenced waist without its wearer", () => {
    const cut = cutGarment(draftGarmentForTest("blocks", null, [
      AutoMovieArchetypeGarmentPiece.trapezoid({
        ...block,
        waist: { type: "section", section: "waist", arc: "frontLeft" },
      }),
    ]));
    assert.ok(!cut.success);
    assert.equal(cut.value, null);
    assert.ok(cut.errors.length > 0);
  });

  it("cuts from four asymmetric arcs of contrasting surface wearers", () => {
    const compiler = new AutoMovieCompilerModel();
    const arcs = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;
    try {
      for (const extent of [0.11, 0.16]) {
        const points = [[extent, 0], [0, -0.08], [-0.09, 0], [0, 0.13]] as const;
        const positions = [0, 2].flatMap((y) => points.flatMap(([x, z]) => [x, y, z]));
        const indices = points.flatMap((_, i) => {
          const j = (i + 1) % points.length;
          return [i, j, j + 4, i, j + 4, i + 4];
        });
        const id = `stand${extent}`;
        const added = compiler.add({
          type: "dressing",
          id,
          layers: [],
          wearer: {
            type: "surface",
            positions,
            indices,
            joints: {},
            sections: { waist: { x: 0, y: 1, z: 0 } },
          },
        });
        assert.ok(added.success);
        const dressing = { target: "dressing", id } as const;
        const waist = compiler.product(dressing, { type: "section", name: "waist" });
        assert.ok(waist.success, waist.success ? "" : JSON.stringify(waist.errors));
        assert.equal(new Set(arcs.map((key) => waist.value[key])).size, 4);
        const garment = draftGarmentForTest("blocks", null, arcs.map((arc) =>
          AutoMovieArchetypeGarmentPiece.trapezoid({
            id: arc,
            waist: { type: "section", section: "waist", arc },
            ease: 0.01,
            hem: 0.2,
            length: 0.1,
            allowance: 0,
            grain: { x: 0, y: 1 },
          })
        ));
        const cut = compiler.product(garment, { type: "cut", dressing });
        assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
        for (const arc of arcs) {
          const width: number = waist.value[arc] + 0.01;
          assert.ok(nclose(cut.value.solution[`${arc}.width`]!, width, 1e-10));
          const outline = cut.value.outlines.find(({ panel }) => panel === arc)!;
          assert.ok(nclose(outline.grossArea, ((0.2 + width) / 2) * 0.1, 1e-10));
        }
      }
    } finally {
      compiler.close();
    }
  });

  it("reproduces the same cut for the same blocks and reports impossible fields in order", () => {
    const first = cutGarment(draftGarmentForTest("blocks", null, [AutoMovieArchetypeGarmentPiece.trapezoid(block)]));
    const second = cutGarment(draftGarmentForTest("blocks", null, [AutoMovieArchetypeGarmentPiece.trapezoid(block)]));
    assert.deepEqual(first, second);
    for (
      const [change, field] of [
        [{ waist: -0.3 }, "waist"],
        [{ ease: -0.5 }, "ease"],
        [{ hem: 0 }, "hem"],
        [{ allowance: -0.01 }, "allowance"],
        [{ length: -0.5 }, "length"],
        [{ dart: { intake: 0, depth: 0.1 } }, "dart.intake"],
        [{ dart: { intake: 0.02, depth: 0.6 } }, "dart.depth"],
      ] satisfies [Partial<AutoMovieArchetypeGarmentPiece.ITrapezoid>, string][]
    ) {
      const result = cutGarment(draftGarmentForTest("blocks", null, [
        AutoMovieArchetypeGarmentPiece.trapezoid({ ...block, ...change }),
      ]));
      assert.ok(!result.success, field);
      assert.ok(
        result.errors.some((error) => error.path === `$.front.${field}`),
        `${field}: ${result.errors.map((error) => error.path).join(", ")}`,
      );
    }
  });
});

it("scopes figure references inside wearer landmark formulas and keeps landmark names", () => {
  const formula = {
    type: "difference" as const,
    left: {
      type: "quotient" as const,
      numerator: { type: "wearerDistance" as const, from: "leftShoulder", to: "rightShoulder" },
      denominator: "shoulderWidth",
    },
    right: {
      type: "power" as const,
      left: {
        type: "sin" as const,
        degrees: {
          type: "wearerAngle" as const,
          from: "leftShoulder",
          to: "rightShoulder",
          run: "x" as const,
          rise: "y" as const,
        },
      },
      right: {
        type: "sqrt" as const,
        of: { type: "wearerJoint" as const, joint: "leftShoulder", axis: "y" as const },
      },
    },
  };
  const block = AutoMovieArchetypeGarmentPiece.block({
    id: "scoped",
    part: {
      figures: [
        { id: "shoulderWidth", value: 0.4 },
        { id: "drop", value: formula },
      ],
    },
  });
  assert.deepEqual(block.figures, [
    { id: "scoped.shoulderWidth", value: 0.4 },
    {
      id: "scoped.drop",
      value: {
        type: "difference",
        left: {
          type: "quotient",
          numerator: { type: "wearerDistance", from: "leftShoulder", to: "rightShoulder" },
          denominator: "scoped.shoulderWidth",
        },
        right: {
          type: "power",
          left: {
            type: "sin",
            degrees: {
              type: "wearerAngle",
              from: "leftShoulder",
              to: "rightShoulder",
              run: "x",
              rise: "y",
            },
          },
          right: {
            type: "sqrt",
            of: { type: "wearerJoint", joint: "leftShoulder", axis: "y" },
          },
        },
      },
    },
  ]);
});

describe("patch constructions", () => {
  it("cuts a single free perimeter without inventing a skin hold", () => {
    const shapes: AutoMovieArchetypeGarmentPiece.IPatch["shape"][] = [
      { type: "strip", width: 0.02, length: 0.1 },
      { type: "cross", width: 0.02, length: 0.1 },
      { type: "x", width: 0.02, length: 0.1 },
      { type: "disc", radius: 0.05, segments: 32 },
      { type: "star", radius: 0.05, inner: 0.02, tips: 5 },
      { type: "leaf", width: 0.04, length: 0.1, segments: 12 },
      { type: "outline", points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }] },
    ];
    for (const shape of shapes) {
      const cut = cutGarment(draftGarmentForTest(shape.type, 0.15, [
        AutoMovieArchetypeGarmentPiece.patch({
          id: shape.type,
          shape,
          allowance: 0.001,
          grain: { x: 0, y: 1 },
        }),
      ]));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const outline = cut.value.outlines[0]!;
      assert.ok(outline.cutArea > outline.grossArea);
      assert.equal(cut.value.topology!.rims.length, 1);
      assert.equal(cut.value.holds.length, 0);
      if (shape.type === "cross" || shape.type === "x")
        assert.ok(nclose(outline.grossArea, 0.0036, 1e-10));
      if (shape.type === "outline")
        assert.ok(nclose(outline.grossArea, 0.005, 1e-10));
      if (shape.type === "strip")
        assert.ok(nclose(outline.grossArea, 0.002, 1e-10));
      if (shape.type === "star") {
        const edges = cut.value.pattern.panels[0]!.edges;
        assert.equal(edges.length, 10);
        for (const [i, edge] of edges.entries()) {
          const { x, y } = edge.points[0]!;
          const radius = i % 2 === 0 ? 0.05 : 0.02;
          assert.ok(nclose(x * x + y * y, radius * radius, 1e-12));
        }
      }
      if (shape.type === "leaf") {
        const sides = cut.value.pattern.panels[0]!.edges;
        assert.equal(sides.length, 2);
        for (const [i, edge] of sides.entries()) {
          assert.equal(edge.points.length, 13);
          const middle = edge.points[6]!;
          assert.ok(nclose(middle.x, i === 0 ? 0.02 : -0.02, 1e-12));
          assert.ok(nclose(middle.y, 0, 1e-12));
        }
      }
      if (shape.type === "disc")
        assert.ok(nclose(outline.grossArea, 0.00780361288, 1e-10));
    }
  });

  it("keeps a patch coverage request, exposes radial ports and reports bad shapes", () => {
    const coverage = {
      standoff: { minimum: 0, maximum: 0.02 },
      regions: [{
        name: "target",
        by: ["bandage"],
        parts: [{
          bounds: [
            { type: "beyond" as const, from: ["base"], to: ["side"], share: 0.06 },
            { type: "before" as const, from: ["base"], to: ["side"], share: 0.1 },
            { type: "beyond" as const, from: ["base"], to: ["up"], share: 0.2 },
            { type: "before" as const, from: ["base"], to: ["up"], share: 0.26 },
          ],
        }],
      }],
    };
    const placement = { translation: { x: 0.08, y: 0.23, z: 0.012 } };
    const block = AutoMovieArchetypeGarmentPiece.patch({
      id: "pad",
      grain: { x: 1, y: 0 },
      allowance: 0,
      coverage,
      placement,
      shape: { type: "strip", width: 0.06, length: 0.1 },
    });
    assert.deepEqual(block.coverage, coverage);
    const cut = cutGarment(draftGarmentForTest("bandage", 0.2, [block]));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.deepEqual(cut.value.placements.pad!.translation, placement.translation);
    assert.ok(cut.value.topology!.rims[0]!.names.every((name) => name === "pad.rim"));
    for (
      const shape of [
        { type: "star", radius: 0.05, inner: 0.02, tips: 5 },
        { type: "disc", radius: 0.05, segments: 7 },
      ] as const
    ) {
      const scoped = AutoMovieArchetypeGarmentPiece.block({
        id: "badge",
        part: AutoMovieArchetypeGarmentPiece.patch({ id: "seal", grain: { x: 1, y: 0 }, allowance: 0, shape }),
      });
      const expanded = AutoMovieCompiler.expandGarmentGroups(scoped);
      assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
      const { ports, pieces } = expanded.value;
      assert.ok(ports && pieces);
      const count = shape.type === "star" ? 10 : 7;
      assert.equal(Object.keys(ports).length, count);
      assert.equal(pieces[0]!.runs.length, count);
      for (const [i, edge] of pieces[0]!.runs.entries()) {
        const key = `edge${i}`;
        const port: AutoMovieArchetypeGarmentPiece.IPort = ports[key]!;
        assert.equal(edge.id, `badge.${key}`);
        assert.equal(edge.from, `badge.corner${i}`);
        assert.deepEqual(
          port.runs.map(({ piece, run }) => [piece, run]),
          [["badge.seal", edge.id]],
        );
        assert.deepEqual(
          port.spans.map(({ panel, edge, from, to }) => [panel, edge, from, to]),
          [["badge.seal", edge.id, 0, 1]],
        );
      }
    }
    const base = { id: "seal", grain: { x: 1, y: 0 }, allowance: 0 };
    const disc = (segments: number) =>
      AutoMovieArchetypeGarmentPiece.patch({ ...base, shape: { type: "disc", radius: 0.05, segments } });
    const pair = draftGarmentForTest("pair", 0.15, [
      AutoMovieArchetypeGarmentPiece.block({ id: "bad", part: disc(2.5) }),
      AutoMovieArchetypeGarmentPiece.block({ id: "good", part: disc(6) }),
    ]);
    const expanded = AutoMovieCompiler.expandGarmentGroups(pair);
    assert.ok(!expanded.success && expanded.errors.some((e) => e.value === 2.5));
    assert.deepEqual(
      expanded.value.pieces!.map(({ id, runs }) => [id, runs.length]),
      [["bad.seal", 0], ["good.seal", 6]],
    );
    assert.deepEqual(
      expanded.value.figures!.map(({ id }) => id),
      ["good.seal.sweep"],
    );
    const invalidCut = cutGarment(pair);
    assert.ok(
      !invalidCut.success &&
        invalidCut.errors.some((e) => e.path === "$.bad.seal.segments" && e.value === 2.5),
    );
    const star = cutGarment(draftGarmentForTest("mark", 0.1, [
      AutoMovieArchetypeGarmentPiece.patch({
        id: "badge",
        grain: { x: 1, y: 0 },
        allowance: 0,
        shape: { type: "star", radius: 0.03, inner: 0.04, tips: 6 },
      }),
    ]));
    assert.ok(!star.success && star.errors.some((e) => e.path.includes("badge.inner")));
    for (const tips of [4.5, 2, Math.pow(2, 32)]) {
      const patch = AutoMovieArchetypeGarmentPiece.patch({
        ...base,
        shape: { type: "star", radius: 0.05, inner: 0.02, tips },
      });
      assert.deepEqual(patch.pieces[0]!.runs, []);
      assert.deepEqual(patch.pieces[0]!.points, []);
      const draft = draftGarmentForTest("seal", 0.2, [patch]);
      const bad = AutoMovieCompiler.expandGarmentGroups(draft);
      assert.ok(!bad.success && bad.errors.some((e) => e.value === tips));
      assert.deepEqual(bad.value.pieces![0]!.runs, []);
      assert.deepEqual(bad.value.pieces![0]!.points, []);
      assert.deepEqual(bad.value.figures, []);
      const cut = cutGarment(draft);
      assert.ok(
        !cut.success &&
          cut.errors.some((e) => e.path === "$.seal.tips" && e.value === tips),
      );
    }
  });
});

describe("wrap courses", () => {
  const towel: AutoMovieArchetypeGarmentPiece.IWrap = {
    id: "towel",
    length: 0.9,
    width: 0.2,
    overlap: 0.1,
    courses: 2,
    ring: "waist",
    allowance: 0,
    origin: { x: 0, y: 0, z: 0.18 },
  };

  it("sews courses while keeping the ends free between buttons or ties", () => {
    for (const fastening of ["button", "tie", undefined] as const) {
      const cut = cutGarment(draftGarmentForTest(towel.id, 0.31, [
        AutoMovieArchetypeGarmentPiece.wrap({ ...towel, fastening }),
      ]));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      assert.equal(cut.value.topology!.seams.length, 1);
      assert.equal(cut.value.topology!.rims.length, 1);
      assert.equal(cut.value.solids?.length ?? 0, fastening === "button" ? 2 : 0);
      assert.equal(cut.value.closures.length, fastening ? 2 : 0);
      const buttons = fastening === "button" ? ["towel.0.button", "towel.1.button"] : [];
      assert.deepEqual(cut.value.sites.map(({ id }) => id), buttons);
      assert.deepEqual((cut.value.solids ?? []).map(({ site }) => site), buttons);
      assert.deepEqual(
        [...new Set(cut.value.topology!.rims[0]!.names)].sort(),
        ["towel.bottom", "towel.end", "towel.start", "towel.top"],
      );
      for (const [i, { id, left, right }] of cut.value.closures.entries()) {
        assert.equal(id, `towel.${i}.${fastening}`);
        assert.equal(left.panel, `towel.${i}`);
        assert.equal(right.panel, `towel.${i}`);
        const pair = cut.value.topology!.closures!.find((closure) => closure.id === id);
        assert.ok(pair);
        const { particles } = cut.value.topology!;
        assert.notEqual(particles[pair.left], particles[pair.right]);
        assert.ok(nclose(right.point.x - left.point.x, 0.8, 1e-10));
        const round = Math.hypot(right.point.x - left.point.x, right.point.y - left.point.y);
        const girth = towel.length - towel.overlap;
        assert.ok(round >= girth * (1 - 1e-6) && round <= 1.2 * girth);
      }
      assert.equal(cut.value.placements["towel.1"]!.around, "waist");
    }
  });

  it("places one or three courses above a moved origin and sews only adjoining edges", () => {
    const origin = { x: 0.1, y: 0.3, z: 0.07 };
    for (const courses of [1, 3]) {
      const band = AutoMovieArchetypeGarmentPiece.wrap({
        ...towel,
        id: "sash",
        ring: "trunk",
        origin,
        courses,
        length: 1.2,
        width: 0.08,
        overlap: 0.18,
        fastening: "tie",
        grain: { x: 0, y: 1 },
        allowance: 0.005,
      });
      const expanded = AutoMovieCompiler.expandGarmentGroups(band);
      assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
      const { ports } = expanded.value;
      assert.ok(ports);
      assert.deepEqual(
        ports.bottom!.runs.map(({ piece, run }) => [piece, run]),
        [["sash.0", "bottom"]],
      );
      assert.deepEqual(
        ports.top!.runs.map(({ piece, run }) => [piece, run]),
        [[`sash.${courses - 1}`, "top"]],
      );
      const cut = cutGarment(draftGarmentForTest("stack", 0.25, [band]));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { placements, topology, pattern, closures } = cut.value;
      assert.ok(topology);
      assert.equal(topology.seams.length, courses - 1);
      assert.equal(closures.length, courses);
      assert.equal(pattern.panels.length, courses);
      for (const [i, panel] of pattern.panels.entries()) {
        const placement = placements[panel.id]!;
        assert.equal(panel.id, `sash.${i}`);
        assert.deepEqual(panel.grain, { x: 0, y: 1 });
        assert.ok(panel.edges.every((e) => e.allowance === 0.005));
        assert.deepEqual(placement.translation, origin);
        assert.equal(placement.around, "trunk");
        assert.ok(nclose(placement.pivot.y, -i * 0.08, 1e-12));
        const pair = closures[i]!;
        assert.deepEqual(
          ports[`start.${i}`]!.runs.map(({ piece, run }) => [piece, run]),
          [[panel.id, "left"]],
        );
        assert.deepEqual(
          ports[`end.${i}`]!.runs.map(({ piece, run }) => [piece, run]),
          [[panel.id, "right"]],
        );
        assert.equal(pair.id, `sash.${i}.tie`);
        assert.equal(pair.left.panel, panel.id);
        assert.equal(pair.right.panel, panel.id);
        assert.ok(nclose(pair.left.point.x, 0.09, 1e-12));
        assert.ok(nclose(pair.left.point.y, 0.04, 1e-12));
        assert.ok(nclose(pair.right.point.y, 0.04, 1e-12));
        assert.ok(nclose(pair.right.point.x - pair.left.point.x, 1.02, 1e-12));
      }
      for (const [i, seam] of topology.seams.entries())
        for (const [j, a] of seam.a.entries()) {
          const b = seam.b[j]!;
          assert.equal(topology.panels[a], `sash.${i}`);
          assert.equal(topology.panels[b], `sash.${i + 1}`);
          assert.equal(topology.particles[a], topology.particles[b]);
        }
    }
  });

  it("sews two scoped wraps through their public ends", () => {
    const part = AutoMovieArchetypeGarmentPiece.wrap({ ...towel, fastening: "button" });
    const lower = AutoMovieArchetypeGarmentPiece.block({ id: "lower", part });
    const upper = AutoMovieArchetypeGarmentPiece.block({ id: "upper", part });
    const a = AutoMovieCompiler.expandGarmentGroups(lower);
    const b = AutoMovieCompiler.expandGarmentGroups(upper);
    assert.ok(a.success && b.success);
    const top = a.value.ports!.top!;
    const bottom = b.value.ports!.bottom!;
    assert.deepEqual(
      top.runs.map(({ piece, run }) => [piece, run]),
      [["lower.towel.1", "lower.top"]],
    );
    assert.deepEqual(
      bottom.runs.map(({ piece, run }) => [piece, run]),
      [["upper.towel.0", "upper.bottom"]],
    );
    const cut = cutGarment(draftGarmentForTest("wide", 0.31, [
      lower,
      upper,
      AutoMovieArchetypeGarmentSeam.join({ id: "middle", a: top, b: bottom }),
      {
        groups: [{
          count: { name: "courses", value: towel.courses, least: 1, reason: "each wrap has courses" },
          index: "i",
          atLast: { openings: { "lower.towel.{i}": { "lower.top": null } } },
          atFirst: { openings: { "upper.towel.{i}": { "upper.bottom": null } } },
        }],
      },
    ]));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const expected = ["lower.towel.0", "lower.towel.1", "upper.towel.0", "upper.towel.1"];
    assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id), expected);
    assert.deepEqual(cut.value.sites.map(({ id }) => id), expected.map((id) => `${id}.button`));
    assert.deepEqual(
      cut.value.solids!.map(({ site }) => site),
      expected.map((id) => `${id}.button`),
    );
    assert.equal(cut.value.topology!.seams.length, 3);
    assert.equal(cut.value.topology!.rims.length, 1);
  });

  it("requires length outside the lap and a whole number of courses", () => {
    const bad = cutGarment(draftGarmentForTest("bad", 0.3, [
      AutoMovieArchetypeGarmentPiece.wrap({ ...towel, fastening: "button", overlap: 0.9 }),
    ]));
    assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("towel.overlap")));
    for (const courses of [1.5, 0, Math.pow(2, 32)]) {
      const draft = draftGarmentForTest("stack", 0.2, [
        AutoMovieArchetypeGarmentPiece.wrap({
          ...towel,
          courses,
          fastening: courses === 1.5 ? undefined : "button",
        }),
      ]);
      assert.deepEqual(draft.pieces, []);
      assert.deepEqual(draft.seams, []);
      assert.deepEqual(draft.closures, []);
      assert.deepEqual(draft.sites, []);
      assert.deepEqual(draft.solids, []);
      const expanded = AutoMovieCompiler.expandGarmentGroups(draft);
      assert.ok(!expanded.success && expanded.errors.some((e) => e.value === courses));
      assert.deepEqual(expanded.value.pieces, []);
      assert.deepEqual(expanded.value.seams, []);
      assert.deepEqual(expanded.value.closures, []);
      assert.deepEqual(expanded.value.sites, []);
      assert.deepEqual(expanded.value.solids, []);
      const cut = cutGarment(draft);
      assert.ok(
        !cut.success &&
          cut.errors.some((e) => e.path === "$.towel.courses" && e.value === courses),
      );
    }
  });
});

describe("sling construction", () => {
  const sheet: AutoMovieArchetypeGarmentPiece.ISling = {
    panel: AutoMovieArchetypeGarmentPiece.strip({
      id: "sheet",
      width: 0.6,
      length: 0.9,
      allowance: 0.01,
      free: { left: "side", right: "side", bottom: "hem", top: "neck" },
    }).pieces[0]!,
    sites: [{ type: "ledge", id: "mount", at: { type: "run", piece: "sheet", run: "top" } }],
    straps: [{
      id: "strap",
      width: 0.04,
      length: 0.4,
      allowance: 0,
      start: { piece: "sheet", points: [{ x: 0.1, y: 0.8 }, { x: 0.14, y: 0.8 }] },
      end: { piece: "sheet", points: [{ x: 0.5, y: 0.8 }, { x: 0.46, y: 0.8 }] },
    }],
  };

  it("sews both ends of the shoulder strap onto an uncut sheet", () => {
    const cut = cutGarment(draftGarmentForTest("sheet", 0.2, [AutoMovieArchetypeGarmentPiece.sling(sheet)]));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.equal(cut.value.topology!.overlays!.length, 2);
    assert.ok(
      cut.value.topology!.overlays!.every((o) => o.above.length === o.below.length && o.above.length >= 2),
    );
    assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.54, 1e-10));
    const topology = cut.value.topology!;
    const mount = topology.sites!.find(({ id }) => id === "mount");
    assert.ok(mount?.type === "face");
    for (const [axis, middle] of [["x", 0.3], ["y", 0.9]] as const) {
      const center = mount.particles.reduce((sum, particle, i) => {
        const draw = topology.particles.indexOf(particle);
        return sum + topology.flat[draw]![axis] * mount.weights[i]!;
      }, 0);
      assert.ok(nclose(center, middle, 1e-10));
    }
    assert.ok(nclose(topology.masses.reduce((a, b) => a + b, 0), (0.54 + 0.016) * 0.2, 1e-10));
    for (const [i, overlay] of topology.overlays!.entries()) {
      for (const [j, draw] of overlay.above.entries()) {
        assert.notEqual(topology.particles[draw], topology.particles[overlay.below[j]!]!);
        assert.equal(topology.panels[draw], "strap");
        assert.ok(nclose(topology.flat[draw]!.y, i === 0 ? 0 : 0.4, 1e-10));
      }
      const xs = overlay.below.map((draw) => {
        assert.equal(topology.panels[draw], "sheet");
        assert.ok(nclose(topology.flat[draw]!.y, 0.8, 1e-10));
        return topology.flat[draw]!.x;
      });
      assert.ok(nclose(Math.min(...xs), i === 0 ? 0.1 : 0.46, 1e-10));
      assert.ok(nclose(Math.max(...xs), i === 0 ? 0.14 : 0.5, 1e-10));
    }
  });

  it("carries a solid and reports an attachment off the sheet", () => {
    const sling = AutoMovieArchetypeGarmentPiece.sling({ ...sheet, sites: [] });
    const mount = AutoMovieArchetypeGarmentClosure.hardware({
      site: sheet.sites[0]!,
      body: { shape: { type: "sphere", radius: 0.02 }, mass: 0.1 },
    });
    const cut = cutGarment(draftGarmentForTest("shell", 0.3, [sling, mount]));
    assert.ok(cut.success && cut.value.solids![0]!.radius > 0);
    assert.equal(cut.value.solids![0]!.site, "mount");
    assert.equal(cut.value.solids![0]!.mass, 0.1);
    const bad = cutGarment(draftGarmentForTest("bad", 0.2, [
      AutoMovieArchetypeGarmentPiece.sling({
        ...sheet,
        straps: [{
          ...sheet.straps[0]!,
          start: { piece: "sheet", points: [{ x: 0, y: 1 }, { x: 0, y: 2 }] },
        }],
      }),
    ]));
    assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("overlays")));
  });
});

it("cuts symbolic wearer landmark formulas and reports missing landmarks in order", () => {
  const surface = AutoMovieArchetypeDressing.surface({
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    joints: {
      leftHand: { x: 0, y: 0, z: 0.5 },
      rightHand: { x: 1, y: 1, z: 0.5 },
    },
  });
  const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: surface, layers: [] });
  const waist = AutoMovieArchetypeGarmentMeasure.product([
    AutoMovieArchetypeGarmentMeasure.wearerDistance("leftHand", "rightHand"),
    AutoMovieArchetypeGarmentMeasure.cos(AutoMovieArchetypeGarmentMeasure.wearerAngle("leftHand", "rightHand", "x", "y")),
  ]);
  const garment = draftGarmentForTest("landmarks", null, [
    AutoMovieArchetypeGarmentPiece.trapezoid({
      id: "front",
      waist,
      ease: 0.01,
      hem: 0.2,
      length: 0.1,
      grain: { x: 0, y: 1 },
      allowance: 0,
    }),
  ]);
  const compiler = new AutoMovieCompilerModel();
  try {
    assert.ok(compiler.add(dressing).success);
    const cut = compiler.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const expected = Math.SQRT2 * Math.cos(Math.PI / 4);
    assert.ok(nclose(cut.value.solution["front.waist"]!, expected, 1e-12));
    assert.ok(nclose(cut.value.solution["front.width"]!, expected + 0.01, 1e-12));
    assert.ok(
      nclose(
        cut.value.outlines[0]!.grossArea,
        ((0.2 + expected + 0.01) / 2) * 0.1,
        1e-10,
      ),
    );
    const missing = draftGarmentForTest("missing", null, [
      AutoMovieArchetypeGarmentPiece.trapezoid({
        id: "front",
        waist: AutoMovieArchetypeGarmentMeasure.wearerJoint("ghost", "y"),
        ease: 0.01,
        hem: 0.2,
        length: 0.1,
        grain: { x: 0, y: 1 },
        allowance: 0,
      }),
    ]);
    const failed = compiler.product(missing, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(!failed.success);
    assert.deepEqual(
      failed.errors.map(({ kind, segments, value }) => [kind, segments, value]),
      [["reference", ["figures", 0, "value", "joint"], "ghost"]],
    );
  } finally {
    compiler.close();
  }
});

it("cuts a trapezoid from a part-model wearer section and reports a missing ring", () => {
  const box = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.3, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {},
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(box) },
    joins: {},
    wearerRings: {
      trunk: {
        points: [
          { x: 0.1, y: 0, z: 0 },
          { x: -0.05, y: 0, z: 0.0866 },
          { x: -0.05, y: 0, z: -0.0866 },
        ],
        line: [{ x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.15, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
    },
  });
  const model = AutoMovieArchetypePart.model("mannequin", AutoMovieArchetypePart.use(assembly));
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "stand",
    wearer: { type: "reference", target: "part-model", id: model.id },
    layers: [],
  });
  const garment = draftGarmentForTest("trunk", null, [
    AutoMovieArchetypeGarmentPiece.trapezoid({
      id: "front",
      waist: AutoMovieArchetypeGarmentMeasure.section("trunk"),
      ease: 0.01,
      hem: 0.4,
      length: 0.1,
      grain: { x: 0, y: 1 },
      allowance: 0,
    }),
  ]);
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([model]).success);
    assert.ok(compiler.add(dressing).success);
    const section = compiler.model.product(
      { target: "dressing", id: "stand" },
      { type: "section", name: "trunk" },
    );
    assert.ok(section.success, section.success ? "" : JSON.stringify(section.errors));
    const waist =
      section.value.frontLeft +
      section.value.frontRight +
      section.value.backLeft +
      section.value.backRight;
    const cut = compiler.model.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.ok(nclose(cut.value.solution["front.waist"]!, waist, 1e-9));
    assert.ok(
      nclose(
        cut.value.outlines[0]!.grossArea,
        ((0.4 + waist + 0.01) / 2) * 0.1,
        1e-9,
      ),
    );
    const missing = draftGarmentForTest("missing", null, [
      AutoMovieArchetypeGarmentPiece.trapezoid({
        id: "front",
        waist: AutoMovieArchetypeGarmentMeasure.section("absent"),
        ease: 0.01,
        hem: 0.4,
        length: 0.1,
        grain: { x: 0, y: 1 },
        allowance: 0,
      }),
    ]);
    const failed = compiler.model.product(missing, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(!failed.success);
    assert.ok(failed.errors.some(({ kind, segments }) =>
      kind === "reference" && segments.includes("absent")
    ));
  } finally {
    compiler.close();
  }
});

it("reports a scoped bad measurement and rejects unequal seam lengths", () => {
  const a = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "a",
    free: { bottom: "edge", left: "edge", top: "edge" },
  });
  const b = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "b",
    length: 0.3,
    free: { bottom: "edge", left: "edge", top: "edge" },
  });
  const mismatch = cutGarment(draftGarmentForTest("bad", 0.2, [
    a,
    b,
    AutoMovieArchetypeGarmentSeam.join({ id: "side", a: a.ports.right!, b: b.ports.right! }),
  ]));
  assert.ok(!mismatch.success && mismatch.errors.some((e) => e.path.includes("seams")));
  const bad = cutGarment(draftGarmentForTest("bad", 0.2, [
    AutoMovieArchetypeGarmentPiece.block({ id: "left", part: AutoMovieArchetypeGarmentPiece.strip({ ...square, width: -0.1 }) }),
  ]));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("left.blank.width")));
});
