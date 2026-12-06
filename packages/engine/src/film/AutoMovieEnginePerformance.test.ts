import {
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePerformance,
  AutoMovieEngineShot,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieActionCall,
  IAutoMovieActorContext,
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UNROTATED: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const IDENTITY: IAutoMovieTransform = AutoMovieEngineTransform.of(ORIGIN, UNROTATED);
const CONTEXT: IAutoMovieActorContext = {
  skeleton: "rig",
  position: ORIGIN,
  facingDeg: 0,
  eyeHeight: 1.6,
  speed: 1,
  restPose: { skeleton: "rig", root: null, joints: [] },
  gaits: [],
};

function hold(start: number): IAutoMovieActionCall {
  return { verb: "hold", actor: "performer", start, duration: 1 };
}

describe("reference actor synthesis", () => {
  it("binds prior rows once for a shot and resumes the last matching pose", () => {
    const ids: string[] = ["performer", "first", "second", "third"];
    const carried: IAutoMoviePose = {
      skeleton: "rig",
      root: null,
      joints: [{ bone: "spine", flexion: 17, abduction: null, twist: null }],
    };
    let priorReads: number = 0;
    const actors: IAutoMovieBeatEndActorState[] = [...ids, "performer"].map(
      (id, index) => ({
        get node(): string {
          ++priorReads;
          return id;
        },
        facing: { x: 0, y: 0, z: 1 },
        transform: IDENTITY,
        pose: index === ids.length ? carried : null,
        motion: null,
        time: 0,
        gaitPhase: null,
        rootVelocity: null,
        footPlants: null,
        mount: null,
      }),
    );
    const previous: IAutoMovieBeatEndState = {
      beat: "prior", shot: "prior", actors,
    };
    const contexts: Map<string, IAutoMovieActorContext> = new Map([
      ["performer", CONTEXT],
    ]);
    const placements: Map<string, IAutoMovieVector3> = new Map(
      ids.map((id) => [id, ORIGIN]),
    );
    const result = AutoMovieEngineShot.performShot({
      script: {
        logline: "A performer holds their pose.",
        theme: "Continuity",
        beats: [{ id: "hold", name: "Hold", summary: "Stay still.", durationHint: 3 }],
        cast: [{ node: "performer", character: "Performer", modelRef: null }],
      },
      staged: {
        success: true,
        mounts: [],
        scene: {
          id: "stage",
          name: "Stage",
          nodes: ids.map((id) => ({
            id,
            model: id,
            transform: IDENTITY,
            motion: null,
            pose: null,
          })),
          lights: [],
          cameras: [
            {
              id: "camera",
              transform: AutoMovieEngineTransform.of({ x: 0, y: 1, z: 3 }, UNROTATED),
              fovY: 45,
              near: 0.1,
              far: 100,
              depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 1 },
            },
          ],
        },
      },
      performance: {
        beat: "hold",
        plan: "Hold the carried pose.",
        draft: [hold(0), hold(1), hold(2)],
        revise: { review: "The held pose continues.", final: null },
        duration: 3,
      },
      synthesize: AutoMovieEnginePerformance.makeActorSynthesizer(contexts, placements),
      skeleton: () => null,
      previous,
    });
    assert.ok(result.success);
    assert.equal(result.motions.performer?.duration, 3);
    assert.deepEqual(result.motions.performer?.keyframes.map((key) => key.pose), [
      carried, carried, carried, carried,
    ]);
    // The stance pass independently checks the performer's first prior row.
    assert.equal(priorReads, actors.length + 1);
  });
});

describe("performance compilation", () => {
  it("masks each repeated source pose once and retains exact seam easing", () => {
    let boneReads: number = 0;
    const root: IAutoMovieTransform = AutoMovieEngineTransform.of(
      { x: 2, y: 0, z: 0 },
      UNROTATED,
    );
    const clip: IAutoMovieMotion = {
      id: "cycle",
      skeleton: "rig",
      duration: 1,
      loop: "repeat",
      keyframes: [0, 0.5, 1].map((time) => ({
        time,
        pose: {
          skeleton: "rig",
          root,
          joints: [
            {
              get bone(): AutoMovieHumanoidBone {
                ++boneReads;
                return "leftUpperArm";
              },
              flexion: 40 * time,
              abduction: null,
              twist: null,
            },
          ],
        },
        expression: null,
        easing: time === 0 ? "step" : "linear",
        bezier: null,
      })),
    };
    const action: IAutoMovieActionCall = {
      verb: "gesture",
      kind: "wave",
      actor: "performer",
      start: 0,
      duration: 3,
      repeat: 3,
      region: "upperBody",
    };
    const result = AutoMovieEnginePerformance.compilePerformance([action], () => clip);
    const motion: IAutoMovieMotion = result.performances.performer!;
    assert.equal(boneReads, clip.keyframes.length);
    assert.deepEqual(motion.keyframes.map((key) => key.time), [0, 0.5, 1, 1.5, 2, 2.5, 3]);
    assert.deepEqual(motion.keyframes.map((key) => key.easing), [
      "step", "linear", "step", "linear", "step", "linear", "linear",
    ]);
    assert.equal(motion.keyframes[2]?.pose.root, root);
    assert.notEqual(motion.keyframes[1]?.pose.joints, motion.keyframes[3]?.pose.joints);
    assert.equal(clip.keyframes[2]?.easing, "linear");
    const sample = AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
    assert.deepEqual([1.25, 0, 2.75, 1].map((time) => sample(time).pose.joints[0]?.flexion), [
      40, 0, 30, 40,
    ]);
  });
});
