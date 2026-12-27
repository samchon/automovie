import type { IAutoMovieStagingOpponent, IAutoMovieStagingOpponentLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listLimits } from "./listLimits";
import { readOpponents } from "./readOpponents";

describe("Identities of the causes of a missed pose", (): void => {
  const pressure = (body: string, part: string, value: number): IAutoMovieStagingOpponentLimit => ({
    type: "limit", body, part, field: "pressure", limit: { value, unit: "Pa" },
  });
  const low = pressure("cart", "rail/pad", 200);
  const high = pressure("cart", "rail/pad", 300);
  const other = pressure("cart/rail", "pad", 200);
  const demand: IAutoMovieStagingOpponentLimit = { ...low, asked: { unit: "Pa", value: 400 } };
  const more: IAutoMovieStagingOpponentLimit = { ...low, asked: { unit: "Pa", value: 500 } };

  test("keep path segments and passes apart in rank and pull order on either side", (): void => {
    const at = (path: string[], passes: number[]): IAutoMovieStagingOpponent =>
      ({ type: "statement", statement: { path, passes } });
    const slash = at(["a/b"], []);
    const nested = at(["a", "b"], []);
    const cycle = at(["a", "b"], [1]);
    const numbered = at(["a", "b", "1"], []);
    const first = [slash, nested, cycle, numbered, at(["a/b"], [])];
    const next = [low, high, other, demand, more, low];
    const result = readOpponents([first, next].map((rank) =>
      rank.map((one, i) => ({
        change: Float64Array.of(1),
        behind: [i % 2 ? null : one, i % 2 ? one : null] as const,
      }))), {
      step: Float64Array.of(0), missed: [new Float64Array(5), new Float64Array(6)],
      active: [Int32Array.of(0, 1, 2, 3, 4), Int32Array.of(0, 1, 2, 3, 4, 5)],
      pressures: [Float64Array.of(3, -4, 2, -1, 5), Float64Array.of(60, -50, 40, -30, 20, -10)],
      rounds: 1, stopped: "settled",
    }, Float64Array.of(1));
    assert.deepEqual(result, [slash, nested, cycle, numbered, low, high, other, demand, more]);
  });

  test("pressed bounds keep distinct pressures, path segments and demands once", (): void => {
    const limits = [low, high, other, demand, more, { ...low }];
    const count = limits.length;
    assert.deepEqual(listLimits({
      box: {
        least: new Float64Array(count), most: new Float64Array(count).fill(1), lines: [], dents: [],
        limits: [...limits, ...Array(count).fill(null)],
      },
    }, { rows: [], pressed: new Int8Array(count).fill(-1) }, []), [low, high, other, demand, more]);
  });
});
