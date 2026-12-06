import type { IAutoMovieViewChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { need } from "./need";
import { section } from "./section";
import { valued } from "./valued";

const E: number = Math.SQRT2 - 1;

describe("section", () => {
  test("admits the numeric chain of a zero-touch circle", () => {
    const out: IAutoMovieViewChain.ISection = section(
      need(
        valued({
          extents: [2, 2, 2, 2],
          shoulders: [E, E, E, E],
          touch: [0, 0, 0, 0],
        }),
      ),
    );
    assert.equal(out.fault, null);
  });
});
