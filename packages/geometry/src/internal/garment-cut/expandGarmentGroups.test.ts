import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { collectSectionNames } from "./collectSectionNames";

test("a partial row resolves chart points and wearer rings without rewriting material labels", () => {
  const piece = "bib.pad.{i.row}.{i.column}";
  const pin = "bib.pin.{i.row}.{i.column}";
  const corner = "corner.{i}";
  const tip = "tip.{i}";
  const at = { type: "mark", piece, point: pin, toward: tip } as const;
  const cell: IAutoMovieGarmentDeclaration.IGroupBody = {
    pieces: [{
      id: piece, grain: { x: 0, y: 1 },
      points: [
        { type: "point", id: pin, x: 0, y: 0 },
        { type: "point", id: corner, x: 1, y: 0 },
        { type: "rotate", id: tip, point: corner, about: pin, degrees: 90 },
      ],
      runs: [
        { id: "base", from: pin, allowance: 0 },
        { id: "side", from: corner, allowance: 0 },
        { id: "back", from: tip, allowance: 0 },
      ],
      placement: { pivot: pin, around: "support.{i.row}", translation: { x: 0, y: 0, z: 0 } },
    }],
    closures: [{ id: "snap.{i}", left: { panel: piece, point: pin }, right: { panel: piece, point: tip } }],
    sites: [{
      type: "ledge", id: "handle.{i}", at,
      stops: [{ closure: "snap.{i}", at: { type: "line", piece, points: [corner, tip] } }],
    }],
    solids: [{
      id: "stud.{i}", site: "handle.{i}", mass: 0.001, shape: { type: "sphere", radius: 0.005 },
      material: {
        id: "coat.{i}", name: "Brass {i.row}", metallic: 1, roughness: 0.3,
        baseColor: { r: 1, g: 0.8, b: 0.4, a: 1, hex: null },
        baseColorTexture: null, emissive: null, opacity: 1,
      },
    }],
  };
  const result = AutoMovieGeometryModel.expandGarmentGroups({ groups: [{
    index: "i", count: { name: "pads", value: 3, least: 1, reason: "Whole pads." },
    sections: [{ count: { name: "rows", value: 2, least: 1, reason: "Whole rows." }, each: [cell, cell] }],
  }] });
  assert.ok(result.success);
  const { pieces, sites, solids } = result.value;
  assert.deepEqual(pieces!.map(({ id, placement }) => [id, placement!.pivot, placement!.around]), [
    ["bib.pad.0.0", "bib.pin.0.0", "support.0"],
    ["bib.pad.0.1", "bib.pin.0.1", "support.0"],
    ["bib.pad.1.0", "bib.pin.1.0", "support.1"],
  ]);
  assert.deepEqual(pieces![2]!.points![2], {
    type: "rotate", id: "tip.2", point: "corner.2", about: "bib.pin.1.0", degrees: 90,
  });
  assert.deepEqual(sites![2], {
    type: "ledge", id: "handle.2",
    at: { type: "mark", piece: "bib.pad.1.0", point: "bib.pin.1.0", toward: "tip.2" },
    stops: [{ closure: "snap.2", at: { type: "line", piece: "bib.pad.1.0", points: ["corner.2", "tip.2"] } }],
  });
  assert.deepEqual(solids!.map(({ material }) => [material!.id, material!.name]), [
    ["coat.0", "Brass {i.row}"], ["coat.1", "Brass {i.row}"], ["coat.2", "Brass {i.row}"],
  ]);
  assert.equal(cell.pieces![0]!.placement!.pivot, pin);
});

test("indexed figure dependencies reach the cut with both names and numeric coefficients resolved", () => {
  const result = AutoMovieGeometryModel.expandGarmentGroups({ groups: [{
    index: "j", first: 1, count: { name: "straps", value: 2, least: 1, reason: "Whole straps." },
    each: {
      figures: [
        { id: "h{j}", value: { type: "section-height", section: "rim{j}" } },
        { id: "w{j}", value: { type: "section", section: "rim{j}", arc: "frontLeft" } },
        { id: "s{j}", value: { type: "quotient", numerator: "h{j}", denominator: "w{j}" } },
        { id: "t{j}", value: { type: "sum", values: ["s{j}", { type: "tan", degrees: "h{j}" }] } },
        { id: "u{j}", value: "t{j}" },
      ],
      pieces: [{
        id: "strap{j}", grain: { x: 0, y: 1 }, runs: [],
        points: [{ type: "point", id: "p", x: { at: 0, plus: { "w{j}": "u{j}", "h{j}": "-{j}" } }, y: 0 }],
      }],
    },
  }] });
  assert.ok(result.success);
  assert.deepEqual([...collectSectionNames(result.value.figures)], ["rim1", "rim2"]);
  assert.deepEqual(result.value.figures!.slice(-3), [
    { id: "s2", value: { type: "quotient", numerator: "h2", denominator: "w2" } },
    { id: "t2", value: { type: "sum", values: ["s2", { type: "tan", degrees: "h2" }] } },
    { id: "u2", value: "t2" },
  ]);
  assert.deepEqual(result.value.pieces![1]!.points, [
    { type: "point", id: "p", x: { at: 0, plus: { w2: "u2", h2: -2 } }, y: 0 },
  ]);
});
