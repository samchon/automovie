import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "../engineConicHermite/create";
import { endLength } from "./endLength";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

// The length by chords over the homogeneous de Casteljau cubic, in deficit/height scale. A polyline of a
// smooth arc falls short by a term in 1 / n², which a second one of twice as many chords removes.
function arc(patch: IAutoMovieConicHermite.IPatch, scale: readonly [number, number]): number {
  return (4 * polyline(patch, scale, 2000) - polyline(patch, scale, 1000)) / 3;
}

function polyline(patch: IAutoMovieConicHermite.IPatch, scale: readonly [number, number], n: number): number {
  const at = (t: number): [number, number] => {
    let row: number[][] = patch.points.map((p, i) => [p[0] * patch.weights[i]!, p[1] * patch.weights[i]!, patch.weights[i]!]);
    while (row.length > 1) row = row.slice(1).map((q, i) => q.map((v, k) => (1 - t) * row[i]![k]! + t * v));
    return [scale[0] * patch.deficit * (row[0]![0]! / row[0]![2]!), scale[1] * patch.height * (row[0]![1]! / row[0]![2]!)];
  };
  let total: number = 0;
  let previous = at(0);
  for (let i: number = 1; i <= n; i++) {
    const next = at(i / n);
    total += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
    previous = next;
  }
  return total;
}

test("encloses the rational end length within its tolerance", (): void => {
  const patch = patchOf();
  for (const scale of [[1, 1], [2, 0.5]] as const) {
    const expected: number = arc(patch, scale);
    const measured: number = endLength(patch, 1e-12, scale)!;
    assert.ok(Math.abs(measured - expected) < 1e-9 * expected, `${scale}: ${measured} vs ${expected}`);
  }
});

test("lies between the chord and the control polygon", (): void => {
  const patch = patchOf();
  const p = patch.points.map((q) => [patch.deficit * q[0], patch.height * q[1]] as const);
  const chord: number = Math.hypot(p[3]![0] - p[0]![0], p[3]![1] - p[0]![1]);
  let polygon: number = 0;
  for (let i: number = 1; i < 4; i++) polygon += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
  const measured: number = endLength(patch, 1e-10)!;
  assert.ok(chord <= measured && measured <= polygon);
});
