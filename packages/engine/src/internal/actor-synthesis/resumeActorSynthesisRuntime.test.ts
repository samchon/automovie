import type { IAutoMovieActorContext, IAutoMovieBeatEndActorState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resumeActorSynthesisRuntime } from "./resumeActorSynthesisRuntime";

const restPose = { skeleton: "rig", root: null, joints: [] };
const context = { skeleton: "rig", gaits: [], position: { x: 0, y: 0, z: 0 }, speed: 1.2, facingDeg: 0, eyeHeight: 1.6, restPose } as IAutoMovieActorContext;

function prior(over: Partial<IAutoMovieBeatEndActorState>): IAutoMovieBeatEndActorState {
  return {
    node: "a",
    transform: { translation: { x: 3, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    facing: { x: 1, y: 0, z: 0 },
    pose: null,
    motion: null,
    time: 2,
    gaitPhase: 0.25,
    gaitPeriod: 1.1,
    rootVelocity: { x: 0.6, y: 5, z: 0.8 },
    footPlants: null,
    mount: null,
    ...over,
  };
}

describe("resumeActorSynthesisRuntime", (): void => {
  test("returns the context itself when no prior row exists", (): void => {
    assert.equal(resumeActorSynthesisRuntime(context, undefined), context);
  });

  test("carries position, heading, gait and horizontal speed from the prior row", (): void => {
    const resumed = resumeActorSynthesisRuntime(context, prior({}));
    assert.deepEqual(resumed.position, { x: 3, y: 0, z: 4 });
    // atan2(x, z) of +X facing is 90°.
    assert.ok(Math.abs(resumed.facingDeg - 90) < 1e-12);
    assert.equal(resumed.gaitPhase, 0.25);
    assert.equal(resumed.gaitPeriod, 1.1);
    // hypot(0.6, 0.8) = 1; the vertical component is ignored.
    assert.equal(resumed.speed, 1);
    assert.equal(resumed.restPose, restPose);
  });

  test("keeps the context speed when the carried speed is at rest, and resumes a carried pose", (): void => {
    const pose = { skeleton: "rig", root: null, joints: [] };
    assert.equal(resumeActorSynthesisRuntime(context, prior({ rootVelocity: null })).speed, 1.2);
    assert.equal(resumeActorSynthesisRuntime(context, prior({ rootVelocity: { x: 1e-7, y: 0, z: 0 } })).speed, 1.2);
    assert.equal(resumeActorSynthesisRuntime(context, prior({ pose })).restPose, pose);
  });
});
