import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { checkFormExpectation } from "./checkFormExpectation";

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

describe("checkFormExpectation", (): void => {
  test("keeps a mutant loose when it passes the same checks as the form", (): void => {
    const check = checkFormExpectation(TWO, { size: { x: { min: 4.9, max: 5.1 } } });
    assert.deepEqual(check.findings, []);
    assert.deepEqual(check.loose, ["box", "hull"]);
    assert.deepEqual(checkFormExpectation(TWO, { size: { x: { min: 4.9, max: 5.1 } }, matches: ["box", "hull"] }).loose, []);
  });

  test("rejects the box and hull mutants that fill an expected gap", (): void => {
    const check = checkFormExpectation(TWO, { empty: [{ x: 0, y: 0, z: 0 }] });
    assert.deepEqual(
      check.findings.map((finding) => [finding.subject, finding.field]),
      [["box", "empty"], ["hull", "empty"]],
    );
    assert.deepEqual(check.loose, []);
  });

  test("checks expected pairs against the measured contacts", (): void => {
    const check = checkFormExpectation(TWO, { pairs: [{ part: "left", other: "right", relation: "touching" }], contact: 0.01, matches: ["box", "hull"] });
    assert.deepEqual(check.findings.map((finding) => finding.field), ["pairs"]);
    const finding = check.findings[0]!;
    assert.equal(finding.field, "pairs");
    if (finding.field !== "pairs") return;
    assert.deepEqual([finding.subject, finding.expected, finding.measured.part, finding.measured.other, finding.measured.relation], [
      "form", { part: "left", other: "right", relation: "touching" }, "left", "right", "apart",
    ]);
    assert.ok(Math.abs(finding.measured.gap - 3) <= 1e-12, `gap ${finding.measured.gap}`);
    assert.deepEqual(checkFormExpectation(TWO, { pairs: [{ part: "right", other: "left", relation: "apart" }], contact: 0.01 }).findings, []);
  });

  test("refuses pairs without a contact distance, an unknown part and a part paired with itself", (): void => {
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "right", relation: "apart" }] }), /^Error: A form expectation with pairs needs a contact distance\.$/);
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "ghost", relation: "apart" }], contact: 0.01 }), /^Error: A form expectation pair names no part "ghost"\.$/);
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "left", relation: "apart" }], contact: 0.01 }), /^Error: A form expectation pair names "left" twice\.$/);
  });

  test("orders pair-name checks before placement, placement before negative distance, and triangle admission last", (): void => {
    const broken: IAutoMovieModelPart = {
      ...part("broken", 0),
      geometry: {
        type: "mesh",
        mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1], skin: null },
      },
    };
    const withBroken = model([part("left", -2), part("right", 2), broken]);
    const pair = { part: "left", other: "right", relation: "apart" as const };
    assert.throws(() => checkFormExpectation(withBroken, { pairs: [{ ...pair, other: "ghost" }] }), /needs a contact distance/);
    assert.throws(() => checkFormExpectation(withBroken, { pairs: [{ ...pair, other: "ghost" }], contact: 0.01 }), /names no part "ghost"/);
    assert.throws(() => checkFormExpectation(withBroken, { pairs: [pair], contact: 0.01 }), /form part "broken"/);
    // The placement fault still wins while the contact distance is also negative.
    assert.throws(() => checkFormExpectation(withBroken, { pairs: [pair], contact: -0.01 }), /form part "broken"/);
    assert.throws(() => checkFormExpectation(TWO, { pairs: [pair], contact: -0.01 }), /nonnegative contact distance/);
    const empty: IAutoMovieModelPart = {
      ...part("empty", 0),
      geometry: { type: "mesh", mesh: { positions: [], normals: null, uvs: null, indices: [], skin: null } },
    };
    const withEmpty = model([part("left", -2), empty]);
    const emptyPair = { part: "left", other: "empty", relation: "apart" as const };
    // The negative distance wins while the mesh is empty and has no triangle.
    assert.throws(() => checkFormExpectation(withEmpty, { pairs: [emptyPair], contact: -0.01 }), /nonnegative contact distance/);
    assert.throws(() => checkFormExpectation(withEmpty, { pairs: [emptyPair], contact: 0.01 }), /has no triangle/);
    // Edits and rebuilds change the first competing error in the same order, then recover.
    const repairedBroken: IAutoMovieModelPart = { ...part("broken", 0) };
    const repaired = model([part("left", -2), part("right", 2), repairedBroken]);
    assert.throws(() => checkFormExpectation(repaired, { pairs: [pair], contact: -0.01 }), /nonnegative contact distance/);
    const recovered = checkFormExpectation(repaired, { pairs: [{ ...pair, relation: "apart" }], contact: 0.01 });
    assert.deepEqual(recovered.findings, []);
    const recoveredEmpty = model([part("left", -2), part("empty", 0)]);
    assert.deepEqual(checkFormExpectation(recoveredEmpty, {
      pairs: [{ part: "left", other: "empty", relation: "apart" }], contact: 0.01,
    }).findings, []);
    // Persistent model edit and recovery: the same model object switches competing faults and recovers.
    const persistent = model([part("left", -2), part("right", 2), broken]);
    assert.throws(() => checkFormExpectation(persistent, { pairs: [pair], contact: 0.01 }), /form part "broken"/);
    assert.throws(() => checkFormExpectation(persistent, { pairs: [pair], contact: -0.01 }), /form part "broken"/);
    persistent.parts[2] = { ...part("broken", 0) };
    assert.throws(() => checkFormExpectation(persistent, { pairs: [pair], contact: -0.01 }), /nonnegative contact distance/);
    assert.deepEqual(checkFormExpectation(persistent, { pairs: [pair], contact: 0.01 }).findings, []);
    persistent.parts[2] = broken;
    assert.throws(() => checkFormExpectation(persistent, { pairs: [pair], contact: 0.01 }), /form part "broken"/);
  });
});
