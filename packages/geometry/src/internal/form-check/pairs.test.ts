import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormCheck,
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
    const at = (a: string, b: string) => {
      const forward = exhaustive.find((row) => row.part === a && row.other === b);
      if (forward !== undefined) return forward;
      const backward = exhaustive.find((row) => row.part === b && row.other === a);
      assert.ok(backward !== undefined, `missing exhaustive pair ${a}/${b}`);
      return {
        ...backward,
        part: a,
        other: b,
        inside: backward.otherInside,
        otherInside: backward.inside,
      };
    };
    assert.deepEqual(pairs(placed, [], contact), []);
    const ids: string[] = NESTED.parts.map((part) => part.id);
    const dense = ids.flatMap((part, i) => ids.slice(i + 1).map((other) => ({ part, other, relation: "touching" as const })));
    const denseFindings = pairFindings(pairs(placed, dense, contact));
    // Every pair whose relation is not touching is a finding; every measured record matches the exhaustive entry.
    for (const finding of denseFindings) {
      const expected = at(finding.expected.part, finding.expected.other);
      assert.deepEqual(
        [finding.measured.part, finding.measured.other, finding.measured.gap, finding.measured.relation],
        [expected.part, expected.other, expected.gap, expected.relation],
      );
      assert.deepEqual([finding.field, finding.subject], ["pairs", "form"]);
    }
    assert.equal(
      denseFindings.length,
      dense.filter((request) => at(request.part, request.other).relation !== "touching").length,
    );
    const matching = dense.filter((request) => at(request.part, request.other).relation === "touching");
    if (matching.length > 0) assert.deepEqual(pairs(placed, matching, contact), []);
    // Repeated and reversed requests keep request order and share the measured record.
    const repeated = [
      { part: "inner", other: "outer", relation: "apart" as const },
      { part: "outer", other: "inner", relation: "apart" as const },
      { part: "side", other: "far", relation: "touching" as const },
    ];
    const repeatedFindings = pairFindings(pairs(placed, repeated, contact));
    assert.equal(repeatedFindings.length, repeated.length);
    assert.equal(repeatedFindings[0]!.measured, repeatedFindings[1]!.measured);
    assert.equal(repeatedFindings[0]!.measured.relation, "contained");
    // Two cubes [20, 21]^3 and [30, 31]^3 are separated in every axis, so their nearest corners lie 9 sqrt(3) apart.
    assert.ok(Math.abs(repeatedFindings[2]!.measured.gap - 9 * Math.sqrt(3)) <= 1e-12, `side/far gap ${repeatedFindings[2]!.measured.gap}`);
  });
});
