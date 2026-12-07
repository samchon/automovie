import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import {
  assert,
  describe,
  test,
} from "../../../../../../test/src/support/unit";
import { prepareHumanArmClearanceRoom } from "../../arm-clearance/HumanArmClearance";
import { prepareHumanArmRoom } from "./prepareHumanArmRoom";

const BASE_ARM: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 8, -5],
  lower: [25, 0, 0],
  hand: [0, 0, 0],
};

function candidate(abduction: number): IAutoMovieMotionHumanArmClearance.IArm {
  return {
    upper: [BASE_ARM.upper[0], abduction, BASE_ARM.upper[2]],
    lower: BASE_ARM.lower,
    hand: BASE_ARM.hand,
  };
}

describe("prepareHumanArmRoom (#4685)", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fullPose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [
      { bone: "leftUpperArm", flexion: 10, abduction: 8, twist: -5 },
      { bone: "leftLowerArm", flexion: 25, abduction: 0, twist: 0 },
      { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      { bone: "rightUpperArm", flexion: 12, abduction: 6, twist: 0 },
      { bone: "rightLowerArm", flexion: 20, abduction: 0, twist: 0 },
    ],
  };

  test("matches full room reading bit-exact across 16 chronological and shuffled candidates while keeping one fixed edit layout", () => {
    let prepareOverlayCalls: number = 0;
    let resolveMapCalls: number = 0;
    const layouts: string[] = [];
    const countedBody: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        preparePose(
          source: IAutoMoviePose,
          requested?: readonly AutoMovieHumanoidBone[],
        ): IAutoMovieSkeletonPoseResolution.IOverlayReader {
          ++prepareOverlayCalls;
          const inner: IAutoMovieSkeletonPoseResolution.IOverlayReader =
            body.poseResolution.preparePose(source, requested);
          return {
            resolve: inner.resolve,
            resolveMap(
              edits: readonly IAutoMovieJointPose[],
            ): IAutoMovieResolvedBones {
              ++resolveMapCalls;
              layouts.push(
                edits
                  .map((e: IAutoMovieJointPose): AutoMovieHumanoidBone => e.bone)
                  .join(","),
              );
              return inner.resolveMap(edits);
            },
          };
        },
      },
    };

    const poseBefore: string = JSON.stringify(fullPose);
    const referenceRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
      prepareHumanArmClearanceRoom(body, "left");
    const fastRoom: ReturnType<ReturnType<typeof prepareHumanArmRoom>> =
      prepareHumanArmRoom(countedBody, "left")(fullPose);
    const samples: readonly number[] = Array.from(
      { length: 16 },
      (_: unknown, i: number): number => i * 4,
    );

    const chronological: number[] = samples.map((deg: number): number =>
      fastRoom(candidate(deg)),
    );
    for (let i: number = 0; i < samples.length; ++i) {
      const arm: IAutoMovieMotionHumanArmClearance.IArm = candidate(samples[i]!);
      const expected: number = referenceRoom(fullPose, arm);
      assert.equal(chronological[i], expected);
    }

    // One overlay prepared for all 16 candidates, with identical fixed bone
    // layout on every call so preparePoseOverlay reuses its bound schedule.
    assert.equal(prepareOverlayCalls, 1);
    assert.equal(resolveMapCalls, 16);
    assert.ok(
      layouts.every(
        (layout: string): boolean => layout === "leftUpperArm,leftLowerArm,leftHand",
      ),
    );

    // Shuffled replay and compareBase fast path reproduce identical values.
    for (const index of [15, 3, 11, 0, 7, 14, 2, 9])
      assert.equal(fastRoom(candidate(samples[index]!)), chronological[index]);
    assert.equal(fastRoom(BASE_ARM, true), referenceRoom(fullPose, BASE_ARM));
    assert.equal(JSON.stringify(fullPose), poseBefore);
  });

  test("handles missing authored slots, opposite-arm obstacles, and reentrant getters without corrupting state", () => {
    const partialPose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [
        { bone: "leftUpperArm", flexion: 10, abduction: 5, twist: 0 },
        { bone: "rightUpperArm", flexion: 15, abduction: 10, twist: 0 },
      ],
    };
    const emptyPose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [{ bone: "rightUpperArm", flexion: 15, abduction: 10, twist: 0 }],
    };
    const obstacle: IAutoMovieMotionHumanColliders.IPlaced = {
      bone: "hips",
      pose: {
        position: { x: 0.25, y: 1.0, z: 0.1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      shapes: [
        {
          kind: "sphere",
          id: "blocker",
          material: "rigid",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          radius: 0.08,
        },
      ],
    };

    const referenceRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
      prepareHumanArmClearanceRoom(body, "left", [obstacle]);
    const partialRoom: ReturnType<ReturnType<typeof prepareHumanArmRoom>> =
      prepareHumanArmRoom(body, "left")(partialPose, [obstacle]);
    for (const deg of [0, 12, 30, 50])
      assert.equal(
        partialRoom(candidate(deg)),
        referenceRoom(partialPose, candidate(deg)),
      );

    // When none of the arm's slots are authored, preparePose is never called.
    let emptyOverlayCalls: number = 0;
    const countedBody: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        preparePose(
          source: IAutoMoviePose,
          requested?: readonly AutoMovieHumanoidBone[],
        ): IAutoMovieSkeletonPoseResolution.IOverlayReader {
          ++emptyOverlayCalls;
          return body.poseResolution.preparePose(source, requested);
        },
      },
    };
    const emptyRoom: ReturnType<ReturnType<typeof prepareHumanArmRoom>> =
      prepareHumanArmRoom(countedBody, "left")(emptyPose, [obstacle]);
    assert.equal(emptyRoom(candidate(25)), referenceRoom(emptyPose, candidate(25)));
    assert.equal(emptyOverlayCalls, 0);

    // Reentrant getter calling the same room reader inside an outer read.
    const fullRoom: ReturnType<ReturnType<typeof prepareHumanArmRoom>> =
      prepareHumanArmRoom(body, "left")(fullPose, [obstacle]);
    const expectedOuter: number = fullRoom(candidate(16));
    const expectedInner: number = fullRoom(candidate(44));
    let observedInner: number = -1;
    const reentrant: IAutoMovieMotionHumanArmClearance.IArm = {
      get upper(): readonly [number, number, number] {
        observedInner = fullRoom(candidate(44));
        return [BASE_ARM.upper[0], 16, BASE_ARM.upper[2]];
      },
      lower: BASE_ARM.lower,
      hand: BASE_ARM.hand,
    };
    assert.equal(fullRoom(reentrant), expectedOuter);
    assert.equal(observedInner, expectedInner);
    // Subsequent call confirms scratch restoration after reentrancy.
    assert.equal(fullRoom(candidate(16)), expectedOuter);
  });

  test("keeps preparePose O(1) across N=10 and N=200 candidates and skips resolveMap on matching compareBase", () => {
    function runCandidates(sampleCount: number): readonly [number, number] {
      let prepareOverlayCalls: number = 0;
      let resolveMapCalls: number = 0;
      const countedBody: IAutoMovieMotionHumanBody = {
        ...body,
        poseResolution: {
          ...body.poseResolution,
          preparePose(
            source: IAutoMoviePose,
            requested?: readonly AutoMovieHumanoidBone[],
          ): IAutoMovieSkeletonPoseResolution.IOverlayReader {
            ++prepareOverlayCalls;
            const inner: IAutoMovieSkeletonPoseResolution.IOverlayReader =
              body.poseResolution.preparePose(source, requested);
            return {
              resolve: inner.resolve,
              resolveMap(
                edits: readonly IAutoMovieJointPose[],
              ): IAutoMovieResolvedBones {
                ++resolveMapCalls;
                return inner.resolveMap(edits);
              },
            };
          },
        },
      };
      const room: ReturnType<ReturnType<typeof prepareHumanArmRoom>> =
        prepareHumanArmRoom(countedBody, "left")(fullPose);
      // Matching base arm under compareBase skips overlay resolution completely.
      room(BASE_ARM, true);
      assert.equal(resolveMapCalls, 0);
      for (let i: number = 0; i < sampleCount; ++i)
        room(candidate((i * 7) % 60));
      return [prepareOverlayCalls, resolveMapCalls];
    }

    const [prep10, maps10]: readonly [number, number] = runCandidates(10);
    const [prep200, maps200]: readonly [number, number] = runCandidates(200);
    assert.equal(prep10, 1);
    assert.equal(prep200, 1);
    assert.equal(maps10, 10);
    assert.equal(maps200, 200);
  });
});
