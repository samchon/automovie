import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieKeyframe,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { cameraGeometryQueryFixture } from "../../../../tooling/test-runner/src/support/engine/cameraGeometryQueryFixture";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { createSkeleton } from "../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

const { camera, root, shot: look, measure } = cameraGeometryQueryFixture;

/**
 * Camera root queries sample the shot placement and the clip root only.
 *
 * Scenarios:
 * 1. Seek across an offset repeat seam, its opening hold and both moving
 *    segments. Shot-local translation, node scale and clip-local root travel
 *    set the exact projected margins without reading authored joint lists.
 * 2. A pose query uses the same motion and world root while reading its joints.
 * 3. Missing motion and empty keyframes still give their located corrections.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Locates the root motion, playback offset, independent shot placement and failure controls.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public camera and pose queries with the same native motion and counts the authored joint accessors each demands.
 * @evidence contracts/development/testing.md#independent-expectations The placement is 1 + t metres and doubles the authored triangular root travel, with a 0.5-second delayed start and a two-second repeat. The pinhole lens divides the resulting world X by ten at five metres depth.
 */
export function test_engine_geometry_query_camera_root_demand(): void {
  const compiled: IAutoMovieCompiledShotSource = look();
  const rig = createSkeleton();
  let jointReads: number = 0;
  const joints: IAutoMoviePose["joints"] = [
    { bone: "spine", flexion: 15, abduction: null, twist: null },
  ];
  function key(time: number, x: number): IAutoMovieKeyframe {
    return {
      time,
      pose: {
        skeleton: rig.id,
        root: root("clip", 0, x).transform,
        get joints(): IAutoMoviePose["joints"] {
          ++jointReads;
          return joints;
        },
      },
      expression: null,
      easing: "linear",
      bezier: null,
    };
  }
  compiled.scene.nodes[0]!.transform.scale.x = 2;
  compiled.models = [{ ...createModel(rig), id: "prop" }];
  compiled.motions = [
    {
      id: "moving",
      skeleton: rig.id,
      duration: 2,
      loop: "repeat",
      keyframes: [key(0, 0), key(1, 4), key(2, 0)],
    },
  ];
  compiled.shot.performances = [
    { node: "front", motion: "moving", startOffset: 0.5 },
  ];
  compiled.shot.objectMotions = [
    {
      id: "front-placement",
      name: null,
      duration: 4,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "front", path: "translation" },
          times: [0, 4],
          values: [1, 0, -5, 5, 0, -5],
          interpolation: "linear",
        },
      ],
    },
  ];
  const shots = new Map([["look", compiled]]);
  const project = (time: number): ReturnType<typeof measure> =>
    measure({ request: camera(["front"], time), compiled: shots });
  const expected: readonly (readonly [number, number])[] = [
    [2.5, 0.65],
    [0.25, 0.875],
    [4, 0.1],
    [1.25, 0.175],
  ];
  for (const [time, margin] of expected) {
    const result = project(time);
    TestValidator.equals("one in-frame root", result.inFrameRootPoints, 1);
    TestValidator.predicate(
      `projection margin at ${time} seconds`,
      nclose(result.minimumRootPointMargin as number, margin, 1e-12),
    );
  }
  TestValidator.equals(
    "camera root query skips joint preparation",
    jointReads,
    0,
  );
  const pose = measure({
    request: { query: "pose", shot: "look", actor: "front", time: 1.25 },
    compiled: shots,
  });
  TestValidator.predicate(
    "same world root",
    nclose(pose.rootX as number, 8.25, 1e-12),
  );
  TestValidator.equals("pose still sees the joint", pose.jointCount, 1);
  TestValidator.predicate("pose reads joint lists", jointReads > 0);

  compiled.motions[0]!.keyframes = [];
  TestValidator.predicate(
    "empty motion still refuses camera sampling",
    throwsError(
      () => project(1.25),
      'motion "moving" must have keyframes to sample',
    ),
  );
  compiled.motions = [];
  TestValidator.predicate(
    "missing motion retains its correction",
    throwsError(
      () => project(1.25),
      'Actor "front" references missing motion "moving"',
    ),
  );
}
