import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftContract } from "@automovie/interface";

import { AnalyticSolidShapes } from "../test/engine/AnalyticSolidShapes";
import { solidJoinCompose } from "./solidJoinCompose";
import { solidJoinCreate } from "./solidJoinCreate";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const COLUMN: IAutoMovieSolidSurface = AnalyticSolidShapes.cylinder("column", [0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], 20);
const FLOOR: IAutoMovieSolidSurface = AnalyticSolidShapes.plane("floor", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);

// A rail on the wrong side of the contact is refused, so the result is its diagnostics alone.
const refusedInput = (station: number): IAutoMovieSolidJoin.IInput => ({
  part: COLUMN,
  host: { type: "surface", surface: FLOOR },
  seed: { phi: 0, s: 0.5, y: 19.6, theta: 0.3 },
  count: 48,
  tolerance: 1e-12,
  grazing: 0.05,
  width: { part: { type: "station", station }, host: (): number => 8 },
});

function details(result: IAutoMovieSolidJoin.IResult): string[] {
  return result.diagnostics.map((d: IAutoMovieLoftContract.IDiagnostic): string => `${d.contract}: ${d.detail}`);
}

describe("solidJoinCreate", (): void => {
  test("an unclamped join composes directly with the given side", (): void => {
    for (const [keep, station] of [
      ["outside", -5],
      ["inside", 5],
    ] as const) {
      const input: IAutoMovieSolidJoin.IInput = refusedInput(station);
      const created: IAutoMovieSolidJoin.IResult = solidJoinCreate(input, keep);
      assert.equal(created.join, null);
      assert.deepEqual(details(created), details(solidJoinCompose(input, keep, false)), keep);
    }
  });
});
