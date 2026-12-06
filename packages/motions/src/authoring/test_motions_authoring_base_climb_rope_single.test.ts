import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import { AutoMovieMotionHumanBase } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ropeFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/ropeFixture";

/**
 * A solo hand changes signed rope stations on a stationary foot lock.
 *
 * Scenarios:
 * 1. The right hand ascends and descends while the feet bear on its release.
 * 2. A hanging entry cannot lower the lock past the bottom of the fixture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the single-hand transfer, terminal support and bottom refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public placement and actual posed grips and feet in both directions.
 * @evidence contracts/development/testing.md#independent-expectations Uses fixed authored line geometry, signed travel and simultaneous measured foot plants during a grip gap.
 */
export async function test_motions_authoring_base_climb_rope_single(): Promise<void> {
  const { at, route, placed, continued, check, locked, grip, tolerance } = await ropeFixture();
  const lone = placed(at, route, ["right"]);
  const loneMoves = check(lone, ["right"], route.rise);
  assert.ok(loneMoves.length > 0);
  for (const move of loneMoves) locked(lone, move);
  const follow: IAutoMovieMotionHumanActionContext = continued(lone);
  const descent = placed(follow, { ...route, rise: -route.rise }, ["right"]);
  const downMoves = check(descent, ["right"], -route.rise);
  assert.ok(downMoves.length > 0);
  for (const move of downMoves) locked(descent, move);
  assert.ok(
    vclose(
      grip("right", descent.bones(0)),
      grip("right", lone.bones(lone.end)),
      tolerance,
    ),
  );
  assert.ok(
    vclose(
      grip("right", descent.bones(descent.end)),
      grip(
        "right",
        lone.bones(
          lone.contacts.find(({ kind }) => kind === "grip")!.start * lone.end,
        ),
      ),
      tolerance,
    ),
  );
  const tooLow = AutoMovieMotionHumanBase.measureClimb(follow, {
    route: { ...route, rise: -2 },
    hands: ["right"],
  });
  assert.ok(!tooLow.success);
  assert.equal(tooLow.axis, "route.rise");
  assert.equal(tooLow.kind, "reach");
}
