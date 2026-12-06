import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionFrameBoundaryToSeconds } from "./productionFrameBoundaryToSeconds";

const FILM: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };

describe("productionFrameBoundaryToSeconds", (): void => {
  test("an integer rate divides the frame by it", (): void => {
    assert.equal(productionFrameBoundaryToSeconds({ frame: 0, frameRate: FILM }), 0);
    assert.equal(productionFrameBoundaryToSeconds({ frame: 36, frameRate: FILM }), 1.5);
  });

  test("an NTSC rate scales by 1001 / 30000", (): void => {
    assert.equal(
      productionFrameBoundaryToSeconds({
        frame: 30_000,
        frameRate: { numerator: 30_000, denominator: 1001 },
      }),
      1001,
    );
  });

  test("equivalent rates give identical bits", (): void => {
    const reduced: number = productionFrameBoundaryToSeconds({
      frame: 7,
      frameRate: { numerator: 24, denominator: 1 },
    });
    const unreduced: number = productionFrameBoundaryToSeconds({
      frame: 7,
      frameRate: { numerator: 48, denominator: 2 },
    });
    assert.ok(Object.is(reduced, unreduced));
    assert.equal(reduced, 7 / 24);
  });

  test("a negative frame throws", (): void => {
    assert.throws(
      (): number => productionFrameBoundaryToSeconds({ frame: -1, frameRate: FILM }),
      { message: "Production frame boundary -1 must be a nonnegative safe integer." },
    );
  });
});
