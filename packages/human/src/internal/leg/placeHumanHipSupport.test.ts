import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanHipSupport } from "./placeHumanHipSupport";

describe("placeHumanHipSupport", () => {
  const rotation: IAutoMovieHumanSegmentJoint["rotation"] = [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ];
  const chain: IAutoMovieHumanSegmentJoint[] = [
    { name: "pelvis", parent: null, offset: [1, 2, 0], rotation },
    { name: "support", parent: "pelvis", offset: [3, 5, 50], rotation },
    { name: "descendant", parent: "support", offset: [7, 11, 13], rotation },
  ];

  test("places the stored support at half breadth with one owned offset", () => {
    const placed = placeHumanHipSupport({ hipJointCentreBreadth: 800 }, chain, "support");
    assert.notEqual(placed, chain);
    assert.equal(placed[0], chain[0]);
    assert.equal(placed[2], chain[2]);
    assert.equal(placed[1]!.rotation, rotation);
    assert.deepEqual(placed[1]!.offset, [3, 5, 400]);
    assert.deepEqual(chain[1]!.offset, [3, 5, 50]);
  });

  test("borrows an already placed chain and rejects inadmissible selection", () => {
    assert.equal(
      placeHumanHipSupport({ hipJointCentreBreadth: 100 }, chain, "support"),
      chain,
    );
    for (const breadth of [0, Number.MIN_VALUE, 801]) {
      assert.throws(
        () => placeHumanHipSupport({ hipJointCentreBreadth: breadth }, chain, "support"),
        /representable positive half-span/,
      );
    }
    assert.throws(
      () => placeHumanHipSupport({ hipJointCentreBreadth: 100 }, chain, "unknown"),
      /joint is absent: unknown/,
    );
  });
});
