import type { IAutoMovieViewAxis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import {
  reflectHumanNativeSourceAxis,
  sampleHumanNativeSourceRows,
} from "./AutoMovieHumanNativeSourceAuthority";

describe("Human native source authority", () => {
  test("reflects the chart across Z and reverses its local v direction", () => {
    const axis: IAutoMovieViewAxis.IAxis = {
      at: (station) => ({
        origin: [station, 2, 3],
        u: [1, 2, 3],
        v: [4, 5, 6],
      }),
    };
    const reflected = reflectHumanNativeSourceAxis(axis);
    assert.deepEqual(reflected.at(7), {
      origin: [7, 2, -3],
      u: [1, 2, -3],
      v: [-4, -5, 6],
    });
    assert.deepEqual(reflectHumanNativeSourceAxis(reflected).at(-2), axis.at(-2));
  });

  test("borrows an unrefined grid and retains each requested row and material break", () => {
    const requested = [4, 0, 2];
    assert.equal(sampleHumanNativeSourceRows(undefined, requested, [0, 4]), requested);
    assert.deepEqual(
      sampleHumanNativeSourceRows(
        { maximumSpeed: 2, materialBreaks: [1] },
        requested,
        [0, 4],
      ),
      [0, 0.5, 1, 1.5, 2, 3, 4],
    );
    assert.deepEqual(requested, [4, 0, 2]);
  });

  test("rejects a nonpositive bound, repeated breaks and rows outside the domain", () => {
    assert.throws(
      () => sampleHumanNativeSourceRows({ maximumSpeed: 0, materialBreaks: [] }, [0, 4], [0, 4]),
      /sampling bound/,
    );
    assert.throws(
      () => sampleHumanNativeSourceRows({ maximumSpeed: 2, materialBreaks: [1, 1] }, [0, 4], [0, 4]),
      /sampling bound/,
    );
    assert.throws(
      () => sampleHumanNativeSourceRows({ maximumSpeed: 2, materialBreaks: [] }, [0, 5], [0, 4]),
      /leaves its material domain/,
    );
  });
});
