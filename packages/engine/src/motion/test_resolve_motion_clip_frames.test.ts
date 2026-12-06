import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMatrix4,
  AutoMovieEngineMotionClip,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineResolve,
  AutoMovieEngineStage,
} from "@automovie/engine";
import type { IAutoMovieClip, IAutoMovieMotion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { bakeTimes } from "../../../../tooling/test-runner/src/support/engine/bakeTimes";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { createSkeleton } from "../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { joint } from "../../../../tooling/test-runner/src/support/engine/joint";
import { keyframe } from "../../../../tooling/test-runner/src/support/engine/keyframe";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { makeScriptWrite } from "../../../../tooling/test-runner/src/support/engine/makeScriptWrite";
import { makeStagingWrite } from "../../../../tooling/test-runner/src/support/engine/makeStagingWrite";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Per-actor clip prefixes resolve the same displayed bone frames as clinical FK
 * through a shorter clip's final hold.
 *
 * Scenarios:
 *
 * 1. Two performers execute elbow clips of different lengths, sharing one
 *    endpoint-inclusive playback clock.
 * 2. Each placed bone agrees between graph and clinical resolution; the
 *    performers' hips remain distinct.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Resolves authored clinical poses and reads independently lowered node matrices.
 * @evidence contracts/development/testing.md#independent-expectations Actor placement multiplies the specialized bone transform and the shorter clip holds at its endpoint.
 * @evidence contracts/development/common.md#meaningful-documentation Two performers with different clip lengths share the endpoint-inclusive clock. Bone transforms agree between graph and clinical resolution, with independent hip placements.
 */
export function test_resolve_motion_clip_frames(): void {
  const staged = AutoMovieEngineStage.stageScene(
    makeScriptWrite(),
    makeStagingWrite(),
  );
  if (!staged.success) throw new Error("stage admission failed");
  const skeleton = createSkeleton(),
    model = createModel(skeleton);
  const nodes = AutoMovieEngineResolve.sceneToNodes({
    scene: staged.scene,
    models: {
      stickman: { ...model, id: "stickman" },
      knightB: { ...model, id: "knightB" },
    },
  });
  function move(seconds: number): IAutoMovieMotion {
    return makeMotion(
      [
        keyframe(0, makePose([joint("leftLowerArm", { flexion: 0 })])),
        keyframe(seconds, makePose([joint("leftLowerArm", { flexion: 40 })])),
      ],
      seconds,
    );
  }
  const players = [
    ["knightA", move(1)],
    ["knightB", move(2)],
  ] as const;
  const clip: IAutoMovieClip = {
    id: "two-performers",
    name: null,
    duration: 2,
    loop: "none",
    tracks: players.flatMap(
      ([actor, motion]) =>
        AutoMovieEngineMotionClip.motionToClip({
          motion,
          skeleton,
          nodePrefix: actor + "/",
        }).clip.tracks,
    ),
  };
  const times = bakeTimes(clip.duration);
  const resolveFrame = AutoMovieEngineResolve.prepareResolveFrame({
    nodes,
    clip,
    limits: [],
  });
  const resolvePose = AutoMovieEngineKinematics.prepareResolvePose(skeleton);
  const readers = players.map(([actor, motion]) => {
    const placement = staged.scene.nodes.find((node) => node.id === actor)!
      .transform;
    return {
      actor,
      sample: AutoMovieEngineMotionSampling.prepareSampleMotion(motion),
      root: AutoMovieEngineMatrix4.compose(
        placement.translation,
        placement.rotation,
        placement.scale,
      ),
    };
  });
  TestValidator.equals("endpoint included", times.at(-1), 2);
  for (const seconds of times) {
    const world = resolveFrame(seconds).world;
    for (const { actor, sample, root } of readers) {
      for (const joint of resolvePose(sample(seconds).pose)) {
        const actual = world.get(actor + "/" + joint.bone)!;
        const expected = AutoMovieEngineMatrix4.multiply(
          root,
          AutoMovieEngineMatrix4.compose(
            joint.worldPosition,
            joint.worldRotation,
            {
              x: 1,
              y: 1,
              z: 1,
            },
          ),
        );
        TestValidator.predicate(
          "bone frame " + actor + "/" + joint.bone,
          vclose(
            AutoMovieEngineMatrix4.position(actual),
            AutoMovieEngineMatrix4.position(expected),
            1e-6,
          ) &&
            qclose(
              AutoMovieEngineMatrix4.decompose(actual).rotation,
              AutoMovieEngineMatrix4.decompose(expected).rotation,
              1e-6,
            ),
        );
      }
    }
    TestValidator.predicate(
      "distinct actor prefixes",
      !vclose(
        AutoMovieEngineMatrix4.position(world.get("knightA/hips")!),
        AutoMovieEngineMatrix4.position(world.get("knightB/hips")!),
        1e-6,
      ),
    );
  }
}
