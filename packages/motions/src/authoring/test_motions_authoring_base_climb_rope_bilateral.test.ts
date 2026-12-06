import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBones } from "@automovie/interface";
import { strict as assert } from "node:assert";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ropeFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/ropeFixture";

/**
 * Two hands change vertical stations with a continuous bearing grip.
 *
 * Scenarios:
 * 1. The grip sockets advance by the signed rise and the lock finishes around the line.
 * 2. Each fixed grip spans the other moving hand's release from the line.
 * 3. The same contacts admit a signed descent back to the opening stations.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the transfer and terminal support contracts.
 * @evidence contracts/development/testing.md#behavioral-verification Reads public Base, Authoring and Evaluator results from a typed fixed line and posed entry.
 * @evidence contracts/development/testing.md#independent-expectations Compares the path and terminal sockets to a fixed authored line and checks the unchanged hand throughout the other's measured release.
 */
export async function test_motions_authoring_base_climb_rope_bilateral(): Promise<void> {
  const { at, route, placed, continued, check, locked, tolerance } = await ropeFixture();
  const both = placed(at, route);
  const moves = check(both, ["left", "right"], route.rise);
  assert.ok(moves.length > 0);
  for (const move of moves) {
    const { hand, time } = move;
    assert.ok(
      both.active(hand === "leftHand" ? "rightHand" : "leftHand", time),
    );
    locked(both, move);
  }
  const initialLock: number = both.events.find(
    ({ name }) => name === "lock",
  )!.time;
  const firstRegrip: number = Math.min(...moves.map(({ time }) => time));
  const firstLocked: IAutoMovieResolvedBones = both.bones(initialLock);
  const raised: IAutoMovieResolvedBones = both.bones(firstRegrip);
  for (const toe of [AutoMovieEngineBoneIndex.leftToes, AutoMovieEngineBoneIndex.rightToes])
    assert.ok(nclose(raised[toe]!.worldPosition.y - firstLocked[toe]!.worldPosition.y, route.rise, 2 * tolerance));

  const down = placed(continued(both), { ...route, rise: -route.rise });
  const downMoves = check(down, ["left", "right"], -route.rise);
  assert.ok(downMoves.length > 0);
  for (const { hand, time } of downMoves)
    assert.ok(down.active(hand === "leftHand" ? "rightHand" : "leftHand", time));
}
