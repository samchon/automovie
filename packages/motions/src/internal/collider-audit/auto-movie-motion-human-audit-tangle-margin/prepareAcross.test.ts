import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { Target } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import { prepareAcross } from "./prepareAcross";

describe("prepareAcross", () => {
  // The placed segment only passes through to the target.
  const mine = {} as IAutoMovieMotionHumanColliders.IPlaced;
  // A target that reads fixed depths and writes fixed room per probe.
  function target(depths: readonly number[], room: readonly number[]): Target {
    return (
      probes: readonly IAutoMovieVector3[],
      _a: IAutoMovieMotionHumanColliders.IPlaced,
      into?: Float64Array,
    ): Float64Array => {
      assert.equal(into?.length, probes.length);
      into!.set(room);
      return Float64Array.from(depths);
    };
  }
  const probes: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];

  test("reads the deepest probe and the largest depth its room allows", () => {
    assert.deepEqual(
      prepareAcross(probes)(mine, target([0.1, 0.3, 0], [0.5, 0.2, 0.4])),
      { depth: 0.3, base: -0.2 },
    );
  });

  test("reads no depth for probes all outside, and their least room as base", () => {
    assert.deepEqual(
      prepareAcross(probes)(mine, target([-0.2, -0.1, -0.4], [1, 1, 1])),
      { depth: 0, base: 0.1 },
    );
  });

  test("reads an unbounded base over no probes", () => {
    assert.deepEqual(prepareAcross([])(mine, target([], [])), {
      depth: 0,
      base: Infinity,
    });
  });
});
