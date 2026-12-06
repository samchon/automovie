import type { IAutoMovieLoftContract, IAutoMovieSolidJoin, IAutoMovieSolidSurface } from "@automovie/interface";

import { HumanSolidShapes } from "../../../../../tooling/test-runner/src/support/engine/HumanSolidShapes";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidJoinCompose } from "./solidJoinCompose";
import { solidJoinCreate } from "./solidJoinCreate";

const COLUMN: IAutoMovieSolidSurface = HumanSolidShapes.cylinder("column", [0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], 20);
const FLOOR: IAutoMovieSolidSurface = HumanSolidShapes.plane("floor", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);

// A rail behind the contact is refused, so the result is its diagnostics alone.
const REFUSED: IAutoMovieSolidJoin.IInput = {
  part: COLUMN,
  host: { type: "surface", surface: FLOOR },
  seed: { phi: 0, s: 0.5, y: 19.6, theta: 0.3 },
  count: 48,
  tolerance: 1e-12,
  grazing: 0.05,
  width: { part: { type: "station", station: -5 }, host: (): number => 8 },
};

function details(result: IAutoMovieSolidJoin.IResult): string[] {
  return result.diagnostics.map((d: IAutoMovieLoftContract.IDiagnostic): string => `${d.contract}: ${d.detail}`);
}

describe("solidJoinCreate", (): void => {
  test("an unclamped join composes directly with the given side", (): void => {
    for (const keep of ["outside", "inside"] as const) {
      const created: IAutoMovieSolidJoin.IResult = solidJoinCreate(REFUSED, keep);
      assert.equal(created.join, null);
      assert.deepEqual(details(created), details(solidJoinCompose(REFUSED, keep, false)), keep);
    }
  });
});
