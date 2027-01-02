import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieFormCheckPairFinding,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { measureModelContacts } from "../model-contacts/measureModelContacts";
import { pairs } from "./pairs";
import { placeForm } from "./placeForm";

const pairFindings = (findings: readonly IAutoMovieFormCheck.IFinding[]): IAutoMovieFormCheckPairFinding[] =>
  findings.map((finding) => {
    assert.equal(finding.field, "pairs");
    if (finding.field !== "pairs") throw new Error("expected a pair finding");
    return finding;
  });

const part = (id: string, x: number): IAutoMovieModelPart => ({
  id,
  name: null,
  geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
  material: null,
  attachedBone: null,
  transform: { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
});
const model = (parts: IAutoMovieModelPart[]): IAutoMovieModel => ({
  id: "pair",
  name: null,
  origin: "generated",
  parts,
  body: null,
  materials: [],
  asset: null,
});
// Two unit cubes centred at x = -2 and x = +2, with the gap between them empty.
const TWO: IAutoMovieModel = model([part("left", -2), part("right", 2)]);

const box = (min: number, max: number): IAutoMovieMesh => {
  const corners: number[][] = [];
  for (let c = 0; c < 8; ++c)
    corners.push([c & 1 ? max : min, c & 2 ? max : min, c & 4 ? max : min]);
  const quads = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];
  return {
    positions: corners.flat(), normals: null, uvs: null,
    indices: quads.flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]), skin: null,
  };
};
const shellPart = (id: string, min: number, max: number): IAutoMovieModelPart => ({
  id, name: null, material: null, attachedBone: null,
  geometry: { type: "mesh", mesh: box(min, max) }, transform: null,
});
const NESTED: IAutoMovieModel = model([
  shellPart("outer", 0, 10),
  shellPart("inner", 2, 8),
  shellPart("side", 20, 21),
  shellPart("far", 30, 31),
]);

describe("pairs", (): void => {
  test("reports only the pairs whose relation or gap departs from the expectation", (): void => {
    const placed = placeForm(TWO);
    assert.deepEqual(pairs(placed, [{ part: "left", other: "right", relation: "apart", gap: { min: 2.9, max: 3.1 } }], 0.01), []);
    const findings = pairFindings(pairs(placed, [
      { part: "right", other: "left", relation: "touching" },
      { part: "left", other: "right", relation: "apart", gap: { min: 0, max: 1 } },
    ], 0.01));
    assert.equal(findings.length, 2);
    assert.deepEqual(findings.map((finding) => [finding.field, finding.subject]), [["pairs", "form"], ["pairs", "form"]]);
    // The measured record includes the analytic box gap and both orientations project onto it.
    assert.equal(findings[0]!.measured.gap, findings[1]!.measured.gap);
    assert.ok(Math.abs(findings[0]!.measured.gap - 3) <= 1e-12, `gap ${findings[0]!.measured.gap}`);
  });

  test("empty, dense, repeated, reversed and nested requests match the exhaustive report in request order", (): void => {
    const placed = placeForm(NESTED);
    const contact: number = 0.5;
    const exhaustive = measureModelContacts(NESTED, { contact });
    const ids: string[] = NESTED.parts.map((part) => part.id);
    const rowFor = (a: string, b: string) => {
      const first: string = ids.indexOf(a) < ids.indexOf(b) ? a : b;
      const second: string = first === a ? b : a;
      const row = exhaustive.find((candidate) => candidate.part === first && candidate.other === second);
      assert.ok(row !== undefined, `missing exhaustive pair ${first}/${second}`);
      return row;
    };
    const expectedFindings = (requests: readonly IAutoMovieFormExpectation.IPair[]) =>
      requests.flatMap((request) => {
        const measured = rowFor(request.part, request.other);
        return measured.relation !== request.relation ||
          (request.gap !== undefined &&
            (measured.gap < request.gap.min || measured.gap > request.gap.max))
          ? [{ field: "pairs", subject: "form", expected: request, measured }]
          : [];
      });
    assert.deepEqual(pairs(placed, [], contact), []);
    const dense = ids.flatMap((part, i) =>
      ids.slice(i + 1).map((other) => ({ part, other, relation: "touching" as const })));
    // The exhaustive report is projected from the original request array, preserving multiplicity and order;
    // the complete finding objects (including both shares) must match.
    assert.deepEqual(pairs(placed, dense, contact), expectedFindings(dense));
    // A nonempty matching control: NESTED outer contains inner.
    const matching: IAutoMovieFormExpectation.IPair = { part: "outer", other: "inner", relation: "contained" };
    assert.equal(rowFor("outer", "inner").relation, "contained");
    assert.deepEqual(pairs(placed, [matching], contact), []);
    // A single sparse request and reversed duplicates compare directly, keeping declaration orientation.
    const reversed: IAutoMovieFormExpectation.IPair = { part: "inner", other: "outer", relation: "apart" };
    const single = pairs(placed, [reversed], contact);
    assert.deepEqual(single, expectedFindings([reversed]));
    const inner = single[0]!;
    assert.equal(inner.field, "pairs");
    if (inner.field !== "pairs") return;
    assert.equal(inner.measured.part, "outer");
    assert.equal(inner.measured.other, "inner");
    assert.deepEqual(inner.measured, rowFor("outer", "inner"));
    const reversedFindings = pairs(placed, [
      { part: "outer", other: "inner", relation: "apart" },
      reversed,
      reversed,
    ], contact);
    assert.deepEqual(reversedFindings, expectedFindings([
      { part: "outer", other: "inner", relation: "apart" },
      reversed,
      reversed,
    ]));
    assert.equal(reversedFindings.length, 3);
    assert.equal(reversedFindings[1]!.measured, reversedFindings[0]!.measured);
    // Deliberately unsorted interleaving: a reversed duplicate is separated by another key.
    const interleaved: IAutoMovieFormExpectation.IPair[] = [
      { part: "inner", other: "outer", relation: "apart" },
      { part: "side", other: "far", relation: "touching" },
      { part: "outer", other: "inner", relation: "apart" },
      { part: "outer", other: "inner", relation: "contained" },
      { part: "inner", other: "outer", relation: "apart" },
    ];
    const interleavedFindings = pairs(placed, interleaved, contact);
    assert.deepEqual(interleavedFindings, expectedFindings(interleaved));
    assert.deepEqual(interleavedFindings.map((finding) => {
      if (finding.field !== "pairs") throw new Error("expected pair finding");
      return finding.expected;
    }), [interleaved[0], interleaved[1], interleaved[2], interleaved[4]]);
    assert.equal(interleavedFindings[0]!.field === "pairs" && interleavedFindings[2]!.field === "pairs"
      ? interleavedFindings[0]!.measured === interleavedFindings[2]!.measured
      : false, true);
    // Two cubes [20, 21]^3 and [30, 31]^3 are separated in every axis, so their nearest corners lie 9 sqrt(3) apart.
    const far: IAutoMovieFormExpectation.IPair = { part: "side", other: "far", relation: "touching" };
    const farFinding = pairs(placed, [far], contact)[0]!;
    assert.equal(farFinding.field, "pairs");
    if (farFinding.field !== "pairs") return;
    assert.ok(Math.abs(farFinding.measured.gap - 9 * Math.sqrt(3)) <= 1e-12, `side/far gap ${farFinding.measured.gap}`);
  });
});