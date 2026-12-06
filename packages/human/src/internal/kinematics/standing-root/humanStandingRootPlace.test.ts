import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanStandingRootPlace } from "./humanStandingRootPlace";

const IDENTITY: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const FLOOR: AutoMovieVector3Tuple = [0, 3 / 5, 4 / 5];

describe("standing root support placement", () => {
  test("regains the reference support height on an oblique floor", () => {
    const reference = standingChain(-4);
    const person = standingChain(-9);
    const placed = humanStandingRootPlace(reference, person, "heel", FLOOR);

    // The support loses five millimetres in Y, hence three along the unit normal.
    const expected: AutoMovieVector3Tuple = [1, 3.8, 4.4];
    const root = placed[0]!;
    for (const axis of [0, 1, 2] as const)
      assert(Math.abs(root.offset[axis] - expected[axis]) <= 1e-12);
    assert.strictEqual(root.rotation, IDENTITY);
    assert.strictEqual(placed[1], person[1]);
    assert.deepEqual(person[0].offset, [1, 2, 2]);
  });

  test("retains a chain already at its reference height", () => {
    const person = standingChain(-9);
    assert.strictEqual(humanStandingRootPlace(standingChain(-9), person, "heel", FLOOR), person);
  });

  test("requires a unit floor normal, one person root and a shared support", () => {
    const person = standingChain(-9);
    const reference = standingChain(-4);
    assert.throws(
      () => humanStandingRootPlace(reference, person, "heel", [0, 2, 0]),
      /unit floor normal/,
    );
    assert.throws(
      () => humanStandingRootPlace(reference, [person[0], { ...person[1], parent: null }], "heel", FLOOR),
      /exactly one root, found 2/,
    );
    assert.throws(
      () => humanStandingRootPlace(reference, [person[0]], "heel", FLOOR),
      /supporting segment is absent: heel/,
    );
  });
});

function standingChain(height: number): [
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentJoint,
] {
  return [
    { name: "root", parent: null, offset: [1, 2, 2], rotation: IDENTITY },
    { name: "heel", parent: "root", offset: [0, height, 0], rotation: IDENTITY },
  ];
}
