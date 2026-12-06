import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionTrajectoryFailure } from "../../../motion/AutoMovieEngineMotionTrajectoryFailure";
import { prepareFailure } from "./prepareFailure";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareFailure", (): void => {
  test("attaches start, trial-end, and probe physical snapshots in-place while preserving Error identity", (): void => {
    const enrich = prepareFailure(
      (t: number) => ({
        inertia: { moments: { x: 1 + t, y: 2, z: 3 }, rotation: IDENTITY },
        relative: { x: 0, y: t, z: 0 },
      }),
      { x: 0, y: 10, z: 0 },
      { relative: 0.1, absolute: 0.5 },
    );

    const original = new AutoMovieEngineMotionTrajectoryFailure(1, 0.25, {
      step: 0.5,
      rms: 2,
      physical: 3,
      kind: "physical",
      start: { q: IDENTITY, w: { x: 1, y: 0, z: 0 } },
      end: { q: IDENTITY, w: { x: 0, y: 2, z: 0 } },
      probe: { time: 1.25, q: IDENTITY, w: { x: 0, y: 0, z: 3 }, error: 3 },
    });

    const enriched = enrich(original);
    assert.equal(enriched, original);
    assert.deepEqual(enriched.targetMomentum, [0, 10, 0]);
    assert.deepEqual(enriched.momentumBudget, [0.1, 0.5]);
    assert.equal(enriched.trialEndTime, 1.5);
    assert.equal(enriched.failedProbeTime, 1.25);
    assert.deepEqual(enriched.startPrincipalMoments, [2, 2, 3]);
    assert.deepEqual(enriched.endPrincipalMoments, [2.5, 2, 3]);
    assert.deepEqual(enriched.principalMoments, [2.25, 2, 3]);
    assert.deepEqual(enriched.relativeMomentum, [0, 1.25, 0]);
    assert.ok(enriched.message.includes("; airborne {"));
  });

  test("records secondary history errors cleanly without losing the original trajectory failure", (): void => {
    const enrich = prepareFailure(
      () => {
        throw new Error("corrupted instant");
      },
      { x: 0, y: 5, z: 0 },
      undefined,
    );
    const original = new AutoMovieEngineMotionTrajectoryFailure(2, 0.1);
    const enriched = enrich(original);
    assert.equal(enriched, original);
    assert.equal(enriched.momentumBudget, null);
    assert.equal(enriched.startHistoryError, "corrupted instant");
    assert.equal(enriched.trialEndTime, null);
  });
});
