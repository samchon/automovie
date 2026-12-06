import { AutoMovieEngineGravity } from "@automovie/engine";
import { AutoMovieMotionHumanCustody } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * The siteswap scheduler preserves prop lineage and dwell.
 *
 * Scenarios:
 *
 * 1. The first six throws of a three-ball cascade recycle the first three
 *    balls in order. Each catch crosses hands and precedes its own next throw.
 * 2. An invalid permutation and an infeasibly low throw have distinct axes.
 * 3. Dropping the first ball removes it from the later throws.
 */
export async function test_motions_authoring_custody_juggle(): Promise<void> {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const props = { pattern: "3", height: 0.9, throws: 6 };
  const plan = AutoMovieMotionHumanCustody.measureJuggle(context, props);
  assert.ok(plan.success);
  assert.equal(plan.props, 3);
  assert.deepEqual(
    plan.beats.map(({ prop }) => prop),
    [0, 1, 2, 0, 1, 2],
  );
  const flight: number = Math.sqrt(
    8 * props.height / AutoMovieEngineGravity.STANDARD,
  );
  assert.ok(Math.abs(plan.beat - flight / 1.5) < 1e-12);
  for (const [index, beat] of plan.beats.entries()) {
    assert.notEqual(beat.from, beat.to);
    assert.ok(Math.abs(beat.catch! - beat.release - flight) < 1e-12);
    const next = plan.beats[index + 3];
    if (next !== undefined) assert.ok(beat.catch! < next.release);
  }
  const collision = AutoMovieMotionHumanCustody.measureJuggle(context, {
    ...props,
    pattern: "32",
  });
  assert.ok(!collision.success && collision.axis === "pattern");
  const low = AutoMovieMotionHumanCustody.measureJuggle(context, {
    ...props,
    height: 0.01,
  });
  assert.ok(
    !low.success && low.axis === "height" && low.feasible?.kind === "range",
  );
  const dropped = AutoMovieMotionHumanCustody.measureJuggle(context, {
    ...props,
    drops: [1],
  });
  assert.ok(dropped.success);
  assert.equal(dropped.beats[0]?.catch, undefined);
  assert.ok(dropped.beats.slice(1).every(({ prop }) => prop !== 0));
}
