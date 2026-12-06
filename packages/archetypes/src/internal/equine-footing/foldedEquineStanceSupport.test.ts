import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { foldedEquineStanceSupport } from "./foldedEquineStanceSupport";

describe("foldedEquineStanceSupport", (): void => {
  const chain: readonly IAutoMovieVector3[] = [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0.5, z: 0 },
    { x: 0, y: 0, z: 0 },
  ];

  test("scales every turn by the share and keeps the release chain", (): void => {
    assert.deepEqual(foldedEquineStanceSupport(chain, [40, -20, 100, 8], 0.25), {
      kind: "folded",
      chain,
      turns: [10, -5, 25, 2],
    });
  });

  test("is unturned at release and fully turned at share 1", (): void => {
    assert.deepEqual(
      foldedEquineStanceSupport(chain, [40, -20, 100, 8], 0).turns,
      [0, -0, 0, 0],
    );
    assert.deepEqual(
      foldedEquineStanceSupport(chain, [40, -20, 100, 8], 1).turns,
      [40, -20, 100, 8],
    );
  });
});
