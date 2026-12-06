import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wearableSoftBodyTestDomain } from "../../../../tooling/test-runner/src/support/engine/wearableSoftBodyTestDomain";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

const TOLERANCE: number = 1e-12;
const BASE: IAutoMovieSoftBodyDomain = wearableSoftBodyTestDomain();
// Free particles under -8 m/s^2 gravity in eighth-second steps.
const DOMAIN: IAutoMovieSoftBodyDomain = {
  ...BASE,
  anchors: [],
  colliders: [],
  solver: { ...BASE.solver, gravity: { x: 0, y: -8, z: 0 } },
};

/** A boundary with no anchors or capsules at an absolute step. */
function empty(step: number): IAutoMovieSoftBodyBoundarySample {
  return { step, anchors: [], capsules: [] };
}

/** Pin particle 0 at (x, 1, 0) on step 2. */
function pin(x: number): IAutoMovieSoftBodyBoundarySample {
  return { ...empty(2), anchors: [{ particle: 0, position: { x, y: 1, z: 0 } }] };
}

/** Whether every coordinate of two states agrees within the tolerance. */
function sameState(a: IAutoMovieSoftBodyState, b: IAutoMovieSoftBodyState): boolean {
  return (
    a.positions.every((value: number, index: number): boolean => nclose(value, b.positions[index]!, TOLERANCE)) &&
    a.velocities.every((value: number, index: number): boolean => nclose(value, b.velocities[index]!, TOLERANCE))
  );
}

describe("AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries", (): void => {
  test("continues a rewound and revised pin with its release velocity, matching an absolute seek", (): void => {
    const begin = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(DOMAIN);
    const run = begin(empty(0));
    const independent = begin(empty(0));
    run.advance(empty(1));
    run.advance(pin(1), null, true);
    run.rewind();
    // One free step: y = 1 - 8 (1/8)^2 = 7/8.
    assert.equal(run.step, 1);
    assert.ok(nclose(run.read().positions[1]!, 0.875, TOLERANCE));
    assert.throws(() => run.advance(empty(3)), { message: /absolute step 2/ });

    run.advance(pin(0.25));
    run.advance(empty(3));
    // The pin moved 1/4 in 1/8 s: release at 2 m/s along x, gravity cancels
    // the held step's vertical velocity.
    const released = run.read();
    assert.ok(nclose(released.positions[0]!, 0.5, TOLERANCE));
    assert.ok(nclose(released.positions[1]!, 1, TOLERANCE));
    assert.ok(nclose(released.velocities[0]!, 2, TOLERANCE));
    assert.ok(nclose(released.velocities[1]!, 0, TOLERANCE));

    run.advance(empty(4));
    const continued = run.read();
    assert.equal(independent.step, 0);
    assert.ok(nclose(independent.read().positions[1]!, 1, TOLERANCE));
    assert.ok(nclose(continued.positions[0]!, 0.75, TOLERANCE));
    assert.ok(nclose(continued.positions[1]!, 0.875, TOLERANCE));

    const releasedAt = (step: number): IAutoMovieSoftBodyBoundarySample => ({ ...empty(step), released: [0] });
    const replayed = AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries({
      ...DOMAIN,
      anchors: BASE.anchors,
    })(4, [releasedAt(0), releasedAt(1), pin(0.25), releasedAt(3), releasedAt(4)]);
    assert.ok(sameState(continued, replayed));
  });

  test("keeps one save: a nested save replaces it, a no-save advance drops it, and rewind restores signed zero", (): void => {
    const begin = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(DOMAIN);
    const run = begin(empty(0));
    run.advance(empty(1));
    run.advance(pin(0.25));
    run.advance(empty(3));
    const released = run.read();

    const checkpointed = begin({
      ...empty(0),
      anchors: [{ particle: 0, position: { x: -0, y: 1, z: 0 } }],
    });
    checkpointed.advance(empty(1), null, true);
    checkpointed.rewind();
    assert.ok(Object.is(checkpointed.read().positions[0], -0));

    let preceding: IAutoMovieSoftBodyState | undefined;
    checkpointed.advance(
      empty(1),
      {
        step: (): void => {
          preceding = checkpointed.read();
          checkpointed.advance(pin(0.25), null, true);
        },
      },
      true,
    );
    assert.throws(() => checkpointed.advance(empty(4)), { message: /absolute step 3/ });
    checkpointed.rewind();
    assert.equal(checkpointed.step, 1);
    assert.throws(() => checkpointed.rewind(), { message: /has no previous step saved/ });
    assert.ok(preceding !== undefined && sameState(checkpointed.read(), preceding));

    checkpointed.advance(pin(0.25), null, true);
    checkpointed.advance(empty(3));
    assert.throws(() => checkpointed.rewind(), { message: /has no previous step saved/ });
    checkpointed.advance(empty(4), null, true);
    checkpointed.rewind();
    assert.ok(sameState(checkpointed.read(), released));
  });

  test("rewinds multi-grip saves, held grips included, to the run that never tried them", (): void => {
    // Two particles joined by a stiff link, each gripped by its own moving anchor.
    const begin = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries({
      ...DOMAIN,
      solver: { ...DOMAIN.solver, stiffness: { structural: 1, shear: 0, bend: 0 } },
    });
    const grips = (step: number, ...xs: (number | null)[]): IAutoMovieSoftBodyBoundarySample => ({
      ...empty(step),
      anchors: xs.flatMap((x, particle) => (x === null ? [] : [{ particle, position: { x, y: 1 - particle / 2, z: 0 } }])),
    });
    const tried = begin(empty(0));
    const direct = begin(empty(0));
    for (const run of [tried, direct]) run.advance(grips(1, 0.125, 0.25));
    // Every trial is saved and rewound, so the saved buffers are reused each time.
    for (const trial of [grips(2, 0.5, null), grips(2, null, -0.5), grips(2, 1, 1), empty(2)]) {
      tried.advance(trial, null, true);
      tried.rewind();
    }
    // A save while both grips hold, then a revised step that releases one.
    tried.advance(grips(2, 0.25, 0.5), null, true);
    tried.advance(grips(3, null, 0.75), null, true);
    tried.rewind();
    tried.advance(empty(3));
    for (const step of [grips(2, 0.25, 0.5), empty(3)]) direct.advance(step);
    assert.equal(tried.step, 3);
    assert.deepEqual(tried.read(), direct.read());
  });
});
