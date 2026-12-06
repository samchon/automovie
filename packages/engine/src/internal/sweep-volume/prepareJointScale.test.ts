import type { IAutoMovieSweep } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedJointScale } from "./IPreparedJointScale";
import { prepareJointScale } from "./prepareJointScale";

function sweep(
  stations: readonly number[],
  scale?: IAutoMovieSweep.IKnot[],
): IAutoMovieSweep {
  return {
    stations: stations.map(
      (at: number): IAutoMovieSweep.IStation =>
        ({ at }) as IAutoMovieSweep.IStation,
    ),
    scale,
  } as IAutoMovieSweep;
}

describe("prepareJointScale", () => {
  test("collects the ends, stations and scale knots once, in order", () => {
    const prepared: IPreparedJointScale = prepareJointScale(
      sweep(
        [0.6, 0.2, 0.6],
        [
          { at: 0, value: 1 },
          { at: 0.4, value: 1 },
          { at: 1, value: 1 },
        ],
      ),
      [false, false, false],
    );
    assert.deepEqual([...prepared.knots], [0, 0.2, 0.4, 0.6, 1]);
  });

  test("multiplies only the joint stations' knots by the factor", () => {
    const prepared: IPreparedJointScale = prepareJointScale(
      sweep([0, 0.5, 1]),
      [false, true, false],
    );
    assert.deepEqual([...prepared.knots], [0, 0.5, 1]);
    assert.deepEqual(
      [0, 1, 2].map((k: number): number => prepared.scaleAtKnot(k, 1.5)),
      [1, 1.5, 1],
    );
  });

  test("starts from the authored scale at each knot", () => {
    // A constant authored scale of 2 reads 2 at every knot.
    const prepared: IPreparedJointScale = prepareJointScale(
      sweep(
        [0, 0.5, 1],
        [
          { at: 0, value: 2 },
          { at: 1, value: 2 },
        ],
      ),
      [true, false, true],
    );
    assert.deepEqual(
      [0, 1, 2].map((k: number): number => prepared.scaleAtKnot(k, 3)),
      [6, 2, 6],
    );
  });
});
