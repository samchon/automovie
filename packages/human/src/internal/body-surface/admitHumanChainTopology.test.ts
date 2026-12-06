import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitHumanChainTopology } from "./admitHumanChainTopology";

describe("admitHumanChainTopology", () => {
  const reference: IAutoMovieHumanSegmentJoint[] = [
    joint("root", null, 0),
    joint("branch", "root", 0),
    joint("__proto__", "branch", 0),
  ];

  test("borrows the reordered candidate and its supplied frame inputs", () => {
    const candidate: IAutoMovieHumanSegmentJoint[] = [
      joint("__proto__", "branch", 300),
      joint("root", null, -10),
      joint("branch", "root", 25),
    ];
    assert.equal(admitHumanChainTopology(reference, candidate), candidate);
    assert.deepEqual(candidate[0]!.offset, [300, 2, -4]);
    assert.notEqual(candidate[0]!.rotation, reference[2]!.rotation);
  });

  test("rejects duplicates, unknown names, changed parents and missing joints", () => {
    assert.throws(
      () => admitHumanChainTopology(reference, [...reference, reference[0]!]),
      /duplicate root/,
    );
    assert.throws(
      () => admitHumanChainTopology(reference, [joint("extra", "root", 0)]),
      /unexpected extra/,
    );
    assert.throws(
      () =>
        admitHumanChainTopology(reference, [
          reference[0]!,
          joint("branch", null, 0),
          reference[2]!,
        ]),
      /parent branch: expected root, received null/,
    );
    assert.throws(
      () => admitHumanChainTopology(reference, reference.slice(0, 2)),
      /missing __proto__/,
    );
  });
});

function joint(
  name: string,
  parent: string | null,
  x: number,
): IAutoMovieHumanSegmentJoint {
  return {
    name,
    parent,
    offset: [x, 2, -4],
    rotation: [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ],
  };
}
