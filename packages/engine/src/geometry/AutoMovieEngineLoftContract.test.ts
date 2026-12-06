import { AutoMovieEngineLoftContract } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("AutoMovieEngineLoftContract", () => {
  test("borrows stations at the minimum rise and refuses shorter rises", () => {
    const stations: readonly number[] = [-2, 0, 2];
    assert.strictEqual(
      AutoMovieEngineLoftContract.stations("loft", stations, 2),
      stations,
    );
    assert.throws(
      () => AutoMovieEngineLoftContract.stations("loft", stations, 0),
      /loft.*positive least step/,
    );
    assert.throws(
      () => AutoMovieEngineLoftContract.stations("loft", stations, 3),
      /loft.*must rise by at least 3 mm/,
    );
  });

  test("admits a ring by its horizontal area and refuses a projected line", () => {
    const ring: readonly AutoMovieVector3Tuple[] = [
      [0, 2, 0],
      [1, -1, 0],
      [0, 3, 1],
    ];
    assert.strictEqual(AutoMovieEngineLoftContract.ring("loft", 4, ring), ring);
    assert.throws(() => AutoMovieEngineLoftContract.ring("loft", 4, [
      ring[0]!,
      ring[1]!,
      [2, 3, 0],
    ]));
  });
});
