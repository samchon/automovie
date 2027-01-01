import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { rectanglePiece } from "../../internal/test/garment/rectanglePiece";
import { AutoMovieArchetypeGarmentDraft } from "./AutoMovieArchetypeGarmentDraft";

it("keeps empty contribution lists independent and appends the draft tail last", () => {
  const draft = () => AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "sparse",
    density: 0.2,
    parts: [{}, { pieces: [rectanglePiece("front")] }, { groups: [], pieces: [] }],
    pieces: [rectanglePiece("back")],
  });
  const first = draft();
  const second = draft();
  assert.deepEqual(first.pieces.map(({ id }) => id), ["front", "back"]);
  assert.equal(Object.hasOwn(first, "groups"), false);
  assert.deepEqual(second, first);
  assert.notEqual(first.pieces, second.pieces);
  for (const field of [
    "figures", "unknowns", "solve", "seams", "overlays", "folds", "closures",
    "finishes", "passages", "holds", "sites", "solids", "limits",
  ] as const) {
    assert.deepEqual(first[field], [], field);
    assert.notEqual(first[field], second[field], field);
  }
});

it("assembles parts in authored order, defaults the name and strips private block ports", () => {
  const port: IAutoMovieGarmentDeclaration.IPort = {
    spans: [{ panel: "first", edge: "bottom", from: 0, to: 1 }],
    runs: [{ piece: "first", run: "bottom" }],
  };
  const seam: IAutoMovieGarmentSeam = {
    id: "join",
    a: port.spans,
    b: [{ panel: "second", edge: "bottom", from: 1, to: 0 }],
  };
  const nested: IAutoMovieGarmentDeclaration.IGroup = {
    index: "j",
    count: { name: "inner", value: 1, least: 1, reason: "one inner panel" },
    each: { pieces: [rectanglePiece("inner")] },
  };
  const group: IAutoMovieGarmentDeclaration.IGroup = {
    index: "i",
    count: { name: "rows", value: 2, least: 1, reason: "two rows" },
    each: {
      pieces: [rectanglePiece("pad.{i}")],
      ports: { side: port },
      groups: [nested],
    },
  };
  const location = { file: "draft.ts", line: 7, column: 3 };
  const draft = AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "assembled",
    density: 0.2,
    spacing: 0.05,
    parts: [
      {
        figures: [{ id: "firstFigure", value: 0.1 }],
        pieces: [rectanglePiece("first")],
        sites: [{
          type: "ledge",
          id: "edge",
          at: { type: "run", piece: "first", run: "bottom" },
        }],
      },
      {
        figures: [{ id: "secondFigure", value: 0.2 }],
        pieces: [rectanglePiece("second")],
        seams: [seam],
        limits: [{ path: "secondLimit", value: 0.2, above: 0, reason: "positive" }],
      },
      { groups: [group] },
      { pieces: [rectanglePiece("block")], ports: { top: port } },
    ],
  });
  assert.equal(draft.type, "garment");
  assert.deepEqual(draft.location, location);
  assert.equal(draft.id, "assembled");
  assert.equal(draft.name, "assembled");
  assert.equal(draft.density, 0.2);
  assert.equal(draft.spacing, 0.05);
  assert.deepEqual(draft.figures!.map(({ id }) => id), ["firstFigure", "secondFigure"]);
  assert.deepEqual(draft.pieces.map(({ id }) => id), ["first", "second", "block"]);
  assert.deepEqual(draft.seams, [seam]);
  assert.deepEqual(draft.sites!.map(({ id }) => id), ["edge"]);
  assert.deepEqual(draft.limits!.map(({ path }) => path), ["secondLimit"]);
  assert.equal("ports" in draft, false);
  assert.equal(draft.groups!.length, 1);
  const each = draft.groups![0]!.each!;
  assert.equal("ports" in each, false);
  assert.equal(each.groups!.length, 1);
  assert.deepEqual(each.groups![0]!.each!.pieces!.map(({ id }) => id), ["inner"]);
  assert.deepEqual(each.pieces!.map(({ id }) => id), ["pad.{i}"]);
});

it("keeps a fractional group count and independent pieces for compiler findings", () => {
  const bad = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "bad",
    density: 0.2,
    parts: [
      { pieces: [rectanglePiece("kept")] },
      {
        groups: [{
          index: "i",
          count: { name: "panels", value: 2.5, least: 1, reason: "whole panels" },
          each: { pieces: [rectanglePiece("pad.{i}")] },
        }],
      },
    ],
  });
  assert.equal(bad.groups![0]!.count.value, 2.5);
  const expanded = AutoMovieCompiler.expandGarmentGroups(bad);
  assert.ok(!expanded.success);
  assert.deepEqual(
    expanded.errors.map(({ kind, value, segments }) => [kind, value, segments.at(-1)]),
    [["range", 2.5, "panels"]],
  );
  assert.deepEqual(expanded.value.pieces!.map(({ id }) => id), ["kept"]);
  const cut = cutGarment(bad);
  assert.ok(!cut.success);
  assert.ok(cut.errors.some(({ kind, path, value }) =>
    kind === "range" && value === 2.5 && path.includes("panels")));
});
