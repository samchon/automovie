import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairRowDraft } from "./IHumanHairRowDraft";
import { chooseHumanHairRows } from "./chooseHumanHairRows";

const STATIONS: number = 65;

/** Strips that wave the more the later they come, with a count of the readings of their rails. */
function strips(): { readonly drafts: IHumanHairRowDraft[]; readonly take: () => number } {
  let reads: number = 0;
  const drafts: IHumanHairRowDraft[] = [2, 3, 2, 3, 2].map((columns, strip): IHumanHairRowDraft => {
    const rails: Float64Array = Float64Array.from({ length: 3 * columns * STATIONS }, (_, i): number => {
      const [row, column] = [Math.floor(i / (3 * columns)), Math.floor(i / 3) % columns];
      const wave: number = 0.002 * strip * AutoMovieGeometryMath.sin(0.21 * row * (1 + strip) + column);
      return [0.01 * column + wave, -0.004 * row, wave / 2][i % 3]!;
    });
    return {
      columns,
      rails: new Proxy(rails, {
        get: (target, key): unknown => {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key) as unknown;
        },
      }),
      along: Float64Array.from({ length: STATIONS }, (__, row): number => row / (STATIONS - 1)),
      rows: [0, STATIONS - 1],
      weight: 1 / columns,
    };
  });
  return {
    drafts,
    take: (): number => {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

/** The recursion that stood here: it ranks every station of every strip, then takes the first. */
function ranked(drafts: readonly IHumanHairRowDraft[], least: number, vertices: number): void {
  let left: number = vertices;
  const candidates: { draft: IHumanHairRowDraft; at: number; error: number }[] = [];
  for (const draft of drafts) {
    const { rails, along, columns, rows, weight } = draft;
    const size: number = 3 * columns;
    const out: { at: number; error: number }[] = [];
    const divide = (low: number, high: number, bound: number): void => {
      if (high <= low + 1) return;
      let [error, at, off]: [number, number, number] = [-1, low + 1, Infinity];
      for (let j: number = low + 1; j < high; ++j) {
        const t: number = (along[j]! - along[low]!) / (along[high]! - along[low]! || 1);
        for (let rail: number = 0; rail < size; rail += 3) {
          const spacing: number = Math.max(0, (j - low) * (high - j) - 4) / 5;
          let sum: number = 1e-6 * (spacing * spacing);
          for (let i: number = rail; i < rail + 3; ++i) {
            const delta: number = rails[j * size + i]! - rails[low * size + i]! * (1 - t) - rails[high * size + i]! * t;
            sum += delta * delta;
          }
          if (sum > error || sum === error && Math.abs(t - 0.5) < off) [error, at, off] = [sum, j, Math.abs(t - 0.5)];
        }
      }
      const own: number = Math.min(bound, error);
      out.push({ at, error: own });
      divide(low, at, own);
      divide(at, high, own);
    };
    divide(0, along.length - 1, Infinity);
    for (const { at, error } of out.sort((a, b) => b.error - a.error))
      if (rows.length < least) rows.push(at);
      else candidates.push({ draft, at, error: error * weight });
  }
  candidates.sort((a, b) => b.error - a.error);
  for (const { draft, at, error } of candidates) {
    if (left < 2 || error < 1e-9) break;
    if (left < draft.columns) continue;
    draft.rows.push(at);
    left -= draft.columns;
  }
  for (const { rows } of drafts) rows.sort((a, b) => a - b);
}

test("strips take the rows of a full ranking without searching between rows that they do not take", (): void => {
  for (const [least, vertices] of [[2, 0], [2, 31], [7, 0], [7, 44], [11, 90], [STATIONS, 0], [2, 10_000]] as const) {
    const [now, before] = [strips(), strips()];
    chooseHumanHairRows(now.drafts, least, vertices);
    ranked(before.drafts, least, vertices);
    assert.deepEqual(now.drafts.map(({ rows }) => rows), before.drafts.map(({ rows }) => rows), `${least} rows, ${vertices} vertices`);

    // Each kept row opens at most two gaps, and each reading of a gap takes nine numbers a rail and station.
    const kept: number = now.drafts.reduce((sum, { rows }) => sum + rows.length - 2, 0);
    const [reads, all]: [number, number] = [now.take(), before.take()];
    if (kept < 100) assert.ok(reads < all, `${reads} of ${all} readings for ${kept} rows`);
    if (kept === 0) assert.ok(reads === now.drafts.reduce((sum, { columns }) => sum + 9 * columns * (STATIONS - 2), 0) && all > 3 * reads);
  }
});
