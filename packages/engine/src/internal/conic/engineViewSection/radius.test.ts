import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { bare } from "./bare";
import { radius } from "./radius";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("reads the ellipse polar jet", (): void => {
  for (const phi of [0.3, 1.7, 4]) {
    const jet = radius(bare(box, shoulders), phi);
    const expected = ConstructionConicFieldOracle.ellipse([3, 0, 0], [2, 0, 0], phi);
    assert.ok(Math.abs(jet[0] - expected[0]) < 1e-14 && Math.abs(jet[1] - expected[2]) < 1e-12 && Math.abs(jet[2] - expected[5]) < 1e-11);
  }
});

test("throws for a failed source", (): void => {
  assert.throws((): unknown => radius(bare(box, [0, E, E, E]), 0.3), /failed/);
});
