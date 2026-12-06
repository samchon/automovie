import type { IAutoMovieMotionFixture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { fixtureEntities } from "../../../../../../tooling/test-runner/src/support/motions/fixtureEntities";
import { seesaw } from "./seesaw";

describe("seesaw", () => {
  test("drops to the positive stop on release, then swaps stops on each push-off, read in any order", () => {
    const { plan } = run(props());
    for (const [seconds, degrees] of [
      [7, -20],
      [3, 20],
      [1, 0],
      [5.5, 0],
      [2.5, 10],
      [4.5, -20],
      [6, 20],
      [3.5, 0],
    ] as const)
      assert.ok(Math.abs(plan.pose(seconds).travels.hanger! - degrees) < 1e-12, `${seconds} s`);
  });

  test("cues the release, each push-off and each landing one rock later", () => {
    assert.deepEqual(run(props()).plan.instants, [
      { name: "release", time: 2 },
      { name: "landed", time: 3 },
      { name: "push1", time: 3 },
      { name: "land1", time: 4 },
      { name: "push2", time: 5 },
      { name: "land2", time: 6 },
      { name: "push3", time: 6 },
      { name: "land3", time: 7 },
    ]);
  });

  test("refuses a push-off before the previous landing, an empty rock, a stop past the hinge and a fixed beam", () => {
    const cases: readonly [Partial<IAutoMovieMotionFixture.ISeesawProps<Link>>, string, number, number | null][] = [
      [{ pushes: [3, 3.5] }, "pushes[1]", 4, null],
      [{ pushes: [2.5] }, "pushes[0]", 3, null],
      [{ rock: 0 }, "rock", 0, null],
      [{ limit: 90 }, "limit", 0, 90],
    ];
    for (const [change, axis, minimum, maximum] of cases) {
      const refused = seesaw({ ...props(), ...change });
      assert.equal(refused.success, false, axis);
      if (refused.success) continue;
      assert.equal(refused.axis, axis);
      assert.deepEqual(
        refused.feasible?.type === "range" ? [refused.feasible.minimum, refused.feasible.maximum] : null,
        [minimum, maximum],
      );
    }
    const fixed = seesaw({ ...props(), beam: "frame" });
    assert.equal(fixed.success, false);
    if (!fixed.success) assert.equal(fixed.axis, "beam");
  });
});

type Link = "frame" | "hanger";

/** A beam rocking to 20 degrees, released at 2 s, one second per rock, pushed off at 3, 5 and 6 s. */
function props(): IAutoMovieMotionFixture.ISeesawProps<Link> {
  return {
    entity: fixtureEntities.swing(),
    placement: fixtureEntities.ORIGIN,
    beam: "hanger",
    limit: 20,
    settle: 2,
    rock: 1,
    pushes: [3, 5, 6],
  };
}

/** The admitted seesaw. */
function run(input: IAutoMovieMotionFixture.ISeesawProps<Link>): IAutoMovieMotionFixture.ISuccess<Link> {
  const result = seesaw(input);
  if (!result.success) throw new Error(`${result.axis}: ${result.reason}`);
  return result;
}
