import assert from "node:assert/strict";
import { test } from "vitest";

import type { IProvenSeam } from "./IProvenSeam";
import { sharePartRings } from "./sharePartRings";

/** A seam from the top of one part to the bottom of another, whose phases run ahead by `turn`. */
function seam(from: string, to: string, turn: number, starts: readonly number[]): IProvenSeam {
  const wrap = (phase: number): number => phase - Math.floor(phase);
  const end = (part: string, end: "first" | "last", way: number, own: readonly number[]): IProvenSeam.IEnd => ({
    boundary: { occurrence: [part], boundary: { loop: "outer", end } } as unknown as IProvenSeam.IEnd["boundary"],
    loft: { type: "loft", name: part, axis: { type: "level", origin: null }, loops: [] },
    station: 0,
    starts: own,
    between: [],
    meet: (phase) => wrap(phase + way),
  });
  return { path: [from, to], ends: [end(from, "last", turn, starts), end(to, "first", -turn, starts.map((at) => wrap(at + turn)))] };
}

test("every ring takes the corners of all seams, each at its own phases", () => {
  for (const order of [[0, 1], [1, 0]]) {
    const all: readonly IProvenSeam[] = [seam("a", "b", 0.25, [0, 0.5]), seam("b", "c", 0.125, [0, 0.5])];
    const { phases, twisted } = sharePartRings(order.map((i) => all[i]!));
    assert.equal(twisted.size, 0);
    // The corners of b are those of a at a quarter more, and its own.
    assert.deepEqual([...phases.values()].map((own) => own.length), [4, 4, 4]);
    const of = (part: string): readonly number[] => phases.get(JSON.stringify([[part], "outer"]))!;
    assert.deepEqual(of("a"), [0, 0.25, 0.5, 0.75]);
    assert.deepEqual(of("b"), [0, 0.25, 0.5, 0.75]);
    assert.deepEqual(of("c"), [0.125, 0.375, 0.625, 0.875]);
  }
});

test("a round of parts closes only where its corners come back to themselves", () => {
  const round = (last: number): ReadonlySet<IProvenSeam> => sharePartRings([
    seam("a", "b", 0.25, [0, 0.4]), seam("b", "c", 0.125, []), seam("c", "a", last, []),
  ]).twisted;
  assert.equal(round(0.625).size, 0);
  assert.deepEqual([...round(0.5)].map(({ path }) => path), [["b", "c"]]);
});
