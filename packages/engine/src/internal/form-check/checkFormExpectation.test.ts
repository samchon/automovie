import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  skeleton: null,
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
    assert.deepEqual(checkFormExpectation(TWO, { pairs: [{ part: "right", other: "left", relation: "apart" }], contact: 0.01 }).findings, []);
  });

  test("refuses pairs without a contact distance, an unknown part and a part paired with itself", (): void => {
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "right", relation: "apart" }] }), /^Error: A form expectation with pairs needs a contact distance\.$/);
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "ghost", relation: "apart" }], contact: 0.01 }), /^Error: A form expectation pair names no part "ghost"\.$/);
    assert.throws(() => checkFormExpectation(TWO, { pairs: [{ part: "left", other: "left", relation: "apart" }], contact: 0.01 }), /^Error: A form expectation pair names "left" twice\.$/);
  });
});
