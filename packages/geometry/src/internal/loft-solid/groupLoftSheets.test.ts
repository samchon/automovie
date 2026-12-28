import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftCell } from "./ILoftCell";
import type { ILoftCrossing } from "./ILoftCrossing";
import { groupLoftSheets } from "./groupLoftSheets";

test("every edge joins two faces where three lines of the surface run over one side", (): void => {
  const cellAt = (...corner: readonly [number, number, number]): ILoftCell =>
    ({ corner, size: 4, near: { type: "union", radius: 0, children: [] } });
  // Two cells share the side at x = 4, and three others lie around them.
  const cells: readonly ILoftCell[] = [cellAt(0, 0, 0), cellAt(4, 0, 0), cellAt(0, 4, 0), cellAt(0, -4, 0), cellAt(0, 0, 4)];
  // The solid covers the middle of the side. Three pockets are cut out of its rim, each between two crossings.
  const crossingAt = (axis: 1 | 2, y: number, z: number, inside: boolean, beside: number): ILoftCrossing =>
    ({ axis, from: [4, y, z], size: 1, inside, cells: [0, 1, beside].map((cell) => ({ cell, mirrored: false })) });
  const crossings: readonly ILoftCrossing[] = [
    crossingAt(1, 0, 0, true, 3), crossingAt(1, 3, 0, false, 2),
    crossingAt(2, 4, 0, true, 2), crossingAt(2, 4, 3, false, 3),
    crossingAt(1, 3, 4, false, 4), crossingAt(1, 0, 4, true, 4),
  ];
  const asked: [number, number, number][] = [];
  const { sheets, count } = groupLoftSheets(cells, crossings, (_, ...place) => {
    asked.push(place);
    return true;
  });
  assert.deepEqual(asked, [[4, 2, 2]]);
  const faces: Map<string, number> = new Map();
  for (const sheet of sheets)
    for (const [i, one] of sheet.entries()) {
      const edge: string = [one, sheet[(i + 1) % sheet.length]!].sort((a, b) => a - b).join();
      faces.set(edge, (faces.get(edge) ?? 0) + 1);
    }
  assert.deepEqual([...new Set(faces.values())], [2]);
  // The third pocket is a sheet by itself, and the others part into two, in both cells.
  // The three cells around have one sheet each.
  assert.equal(count, 2 * 3 + 3);
});

test("disambiguating an ambiguous side reuses the base union-find of unambiguous sides without rescanning them", (): void => {
  const cellAt = (...corner: readonly [number, number, number]): ILoftCell =>
    ({ corner, size: 4, near: { type: "union", radius: 0, children: [] } });
  const cells: ILoftCell[] = [
    cellAt(0, 0, 0), cellAt(4, 0, 0), cellAt(0, 4, 0), cellAt(0, -4, 0), cellAt(0, 0, 4),
  ];
  const crossingAt = (axis: 1 | 2, y: number, z: number, inside: boolean, beside: number): ILoftCrossing =>
    ({ axis, from: [4, y, z], size: 1, inside, cells: [0, 1, beside].map((cell) => ({ cell, mirrored: false })) });
  const crossings: ILoftCrossing[] = [
    crossingAt(1, 0, 0, true, 3), crossingAt(1, 3, 0, false, 2),
    crossingAt(2, 4, 0, true, 2), crossingAt(2, 4, 3, false, 3),
    crossingAt(1, 3, 4, false, 4), crossingAt(1, 0, 4, true, 4),
  ];
  // Add 120 disjoint unambiguous two-crossing sides (3 cells per edge so each pair appears once per crossing).
  const extraGroups: number = 40;
  const extraSides: number = 3 * extraGroups;
  for (let i: number = 0; i < extraGroups; ++i) {
    const a: number = cells.length;
    const base: number = 20 + 12 * i;
    cells.push(cellAt(base, 0, 0), cellAt(base + 4, 0, 0), cellAt(base, 4, 0));
    const triad = [{ cell: a, mirrored: false }, { cell: a + 1, mirrored: false }, { cell: a + 2, mirrored: false }];
    crossings.push(
      { axis: 2, from: [base + 4, 4, 0], size: 1, inside: true, cells: triad },
      { axis: 2, from: [base + 4, 4, 3], size: 1, inside: false, cells: triad },
    );
  }
  let unions: number = 0;
  const { count } = groupLoftSheets(cells, crossings, () => true, (u) => {
    unions = u;
  });
  // Unambiguous sides are unioned once (extraSides + 6 plain sides around the pockets) plus 2 passes over the 1 parted side (3 pairs * 2).
  // Rebuilding all sides per round would perform >= 2 * extraSides = 240 unions.
  assert.ok(unions > extraSides && unions < extraSides + 30, `expected single pass over unambiguous sides, got ${unions}`);
  assert.equal(count, 2 * 3 + 3 + 3 * extraGroups);
});
