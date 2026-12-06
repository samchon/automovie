import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { partition } from "./partition";

describe("partition", () => {
  const right = { id: "right", authority: "seam", start: 1, end: 0.5, walk: 1 } as const;
  test("splits a coarse use at two finer intervals and orients walks", () => {
    assert.deepStrictEqual(
      partition([
        right,
        { id: "coarse", authority: "seam", start: 0, end: 1, walk: 1 },
        { id: "left", authority: "seam", start: 0.5, end: 0, walk: 1 },
      ]),
      {
        atoms: [
          { authority: "seam", start: 0, end: 0.5, uses: ["coarse", "left"], walks: [1, -1] },
          { authority: "seam", start: 0.5, end: 1, uses: ["coarse", "right"], walks: [1, -1] },
        ],
        diagnostics: [],
      },
    );
  });
  test("keeps an exact authority name and reports an interior gap", () => {
    const gap = partition([
      { id: "first", authority: " a ", start: 0, end: 0.25, walk: 1 },
      { id: "second", authority: " a ", start: 0.75, end: 1, walk: -1 },
    ]);
    assert.deepStrictEqual(gap.atoms[1], {
      authority: " a ",
      start: 0.25,
      end: 0.75,
      uses: [],
      walks: [],
    });
    assert.deepStrictEqual(gap.diagnostics, ['Uncovered boundary atom " a " [0.25,0.75]']);
  });
  test("reports overfull and equally directed atoms", () => {
    assert.deepStrictEqual(
      partition([
        { id: "a", authority: "s", start: 0, end: 1, walk: 1 },
        { id: "b", authority: "s", start: 0, end: 1, walk: -1 },
        { id: "c", authority: "s", start: 1, end: 0, walk: 1 },
      ]).diagnostics,
      ['Overfull declared boundary atom "s" [0,1]: 3 uses'],
    );
    assert.deepStrictEqual(
      partition([
        { id: "a", authority: "s", start: 0, end: 1, walk: 1 },
        { id: "b", authority: "s", start: 1, end: 0, walk: -1 },
      ]).diagnostics,
      ['Equal directed walks on boundary atom "s" [0,1]'],
    );
  });
  test("sorts authorities by code unit", () => {
    const atoms = partition([
      { id: "x", authority: "b", start: 0, end: 1, walk: 1 },
      { id: "y", authority: "B", start: 0, end: 1, walk: 1 },
    ]).atoms;
    assert.deepStrictEqual(atoms.map((atom) => atom.authority), ["B", "b"]);
  });
  test("returns nothing for no uses", () => {
    assert.deepStrictEqual(partition([]), { atoms: [], diagnostics: [] });
  });
  test("refuses invalid intervals, empty names and duplicate IDs", () => {
    assert.throws(() => partition([{ ...right, start: 2 }]), /\[0,1\]/);
    assert.throws(() => partition([{ ...right, id: "" }]), /nonempty IDs/);
    assert.throws(() => partition([{ ...right, authority: "" }]), /nonempty IDs/);
    assert.throws(
      () => partition([right, { ...right, authority: "other" }]),
      /unique IDs/,
    );
  });
});
