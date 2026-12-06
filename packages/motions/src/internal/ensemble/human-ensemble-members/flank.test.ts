import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEnsemble, IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { flank } from "./flank";

/** A free member at a slot, or slotless. */
function member(body: IAutoMovieMotionHumanBody, index: number, slot: Pick<IAutoMovieMotionHumanFormation.ILocal, "block" | "file"> | null): IAutoMovieMotionHumanEnsemble.IMember {
  return {
    index,
    subject: `member${index}`,
    role: null,
    body,
    pool: 0,
    attributes: {},
    proficiency: { type: "level", level: "trained" },
    place: { at: { x: index, y: 0, z: 0 }, yaw: 0 },
    slot: slot === null ? null : { lateral: 0, depth: 0, facing: 0, rank: 0, ...slot },
    detail: "full",
    prop: (name: string): string => `member${index}.${name}`,
  };
}

const indices = (members: readonly IAutoMovieMotionHumanEnsemble.IMember[]): number[] =>
  members.map(({ index }) => index);

/** Two arc blocks; flank reads only the members' slots. */
const FORMATION: IAutoMovieMotionHumanFormation = {
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
  blocks: [
    { layout: { kind: "arc", radius: 2, arcDegrees: 90 }, count: 3 },
    { layout: { kind: "arc", radius: 3, arcDegrees: 90 }, count: 4 },
  ],
};

describe("flank", () => {
  test("takes the first and the last member without a formation", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const free = [member(body, 0, null), member(body, 1, null), member(body, 2, null)];
    assert.deepEqual(indices(flank(free, undefined)), [0, 2]);
    assert.deepEqual(indices(flank([free[1]!], undefined)), [1]);
    assert.deepEqual(flank([], undefined), []);
  });

  test("takes file 0 of every block, then each block's last free file", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const free = [
      member(body, 0, { block: 0, file: 0 }),
      member(body, 1, { block: 0, file: 1 }),
      member(body, 2, { block: 0, file: 2 }),
      member(body, 3, { block: 1, file: 0 }),
      member(body, 4, { block: 1, file: 3 }),
      member(body, 5, null),
    ];
    assert.deepEqual(indices(flank(free, FORMATION)), [0, 3, 2, 4]);
  });

  test("counts a lone file-0 block once", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const free = [member(body, 0, { block: 0, file: 0 }), member(body, 1, { block: 1, file: 0 })];
    assert.deepEqual(indices(flank(free, FORMATION)), [0, 1]);
  });
});
