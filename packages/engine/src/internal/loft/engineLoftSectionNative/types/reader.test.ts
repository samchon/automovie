import type { IAutoMovieViewChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { Reader } from "../Reader";
import { need } from "../need";
import { valued } from "../valued";
import { reader } from "./reader";

const E: number = Math.SQRT2 - 1;

describe("reader", () => {
  test("reads the radius jet of a zero-touch circle chain", () => {
    const read: Reader = reader(
      need(
        valued({
          extents: [2, 2, 2, 2],
          shoulders: [E, E, E, E],
          touch: [0, 0, 0, 0],
        }),
      ),
    );
    const at: IAutoMovieViewChain.IReading | null = read(1);
    assert.ok(at !== null);
    if (at === null) return;
    assert.ok(Math.abs(at.radial[0] - 2) < 1e-9);
    assert.ok(Math.abs(at.point[0] - 2 * Math.cos(1)) < 1e-9);
  });
});
