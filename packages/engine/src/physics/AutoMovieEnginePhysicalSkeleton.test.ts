import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMark,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalSkeleton } from "../index";

describe("AutoMovieEnginePhysicalSkeleton.prepareMark", (): void => {
  /**
   * Articulated bodies at one cached instant become bone segments between joined
   * segments and joint points at every segment, for any rig.
   *
   * Scenarios:
   *
   * 1. A two-bone chain of three segments, `root`, `mid` and `tip`, joined root to
   *    mid and mid to tip, gives two bone segments from parent to child position
   *    and three joint points at the segments' positions, at paths under the body
   *    and its bones, unanchored.
   * 2. Two bodies give each body's marks under its own id, body by body.
   * 3. A frame that lacks a segment the profile names is refused naming the body and
   *    the bone.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains how a cached frame becomes body-owned point and bone marks and what a missing segment diagnoses.
   * @evidence contracts/development/testing.md#behavioral-verification Builds marks from a three-segment chain, repeats with two bodies and removes an expected frame segment.
   * @evidence contracts/development/testing.md#independent-expectations Three segment origins and two explicit parent edges fix positions, paths and counts. The missing segment refusal identifies its body and bone.
   */
  test("articulated bodies at one cached instant become bone segments between joined segments and joint points at every segment, for any rig", (): void => {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const rest: IAutoMovieRigidTransform = { position: zero, rotation: identity };
    function profile(bones: string[]): IAutoMoviePhysicalProfile {
      return {
        id: bones.join("-"),
        mass: bones.length,
        centerOfMass: zero,
        materials: [],
        provenance: "test chain",
        segments: bones.map(
          (bone: string): IAutoMoviePhysicalSegment => ({
            bone,
            neutral: rest,
            mass: 1,
            centerOfMass: zero,
            inertia: { x: 1, y: 1, z: 1 },
            inertiaRotation: identity,
            shapes: [],
          }),
        ),
        joints: bones.slice(1).map(
          (child: string, i: number): IAutoMoviePhysicalJoint => ({
            id: child,
            parent: bones[i]!,
            child,
            parentFrame: rest,
            childFrame: rest,
            axes: [],
          }),
        ),
      };
    }
    function frame(
      bodies: Record<string, Record<string, [number, number, number]>>,
    ): IAutoMoviePhysicalFrame {
      return {
        time: 0,
        bodies: Object.fromEntries(
          Object.entries(bodies).map(([id, segments]) => [
            id,
            Object.fromEntries(
              Object.entries(segments).map(
                ([bone, [x, y, z]]): [string, IAutoMoviePhysicalSegmentState] => [
                  bone,
                  {
                    position: { x, y, z },
                    rotation: identity,
                    velocity: zero,
                    angularVelocity: zero,
                  },
                ],
              ),
            ),
          ]),
        ),
      };
    }
    function shape(mark: IAutoMovieMark): unknown[] {
      return [mark.path, mark.kind, mark.shape, mark.anchor];
    }

    // 1. A two-bone chain.
    const chain: IAutoMovieMark[] = AutoMovieEnginePhysicalSkeleton.prepareMark([
      { id: "arm", profile: profile(["root", "mid", "tip"]) },
    ])(frame({ arm: { root: [0, 1, 0], mid: [0, 2, 0], tip: [1, 2, 0] } }));
    assert.deepEqual(chain.map(shape), [
      [
        "arm/mid/bone",
        "bone",
        { type: "segments", points: [0, 1, 0, 0, 2, 0] },
        null,
      ],
      [
        "arm/tip/bone",
        "bone",
        { type: "segments", points: [0, 2, 0, 1, 2, 0] },
        null,
      ],
      ["arm/root/joint", "joint", { type: "points", points: [0, 1, 0] }, null],
      ["arm/mid/joint", "joint", { type: "points", points: [0, 2, 0] }, null],
      ["arm/tip/joint", "joint", { type: "points", points: [1, 2, 0] }, null],
    ], "two bones and three joints");

    // 2. Two bodies.
    assert.deepEqual(AutoMovieEnginePhysicalSkeleton.prepareMark([
        { id: "a", profile: profile(["p", "q"]) },
        { id: "b", profile: profile(["p", "q"]) },
      ])(
        frame({
          a: { p: [0, 0, 0], q: [1, 0, 0] },
          b: { p: [5, 0, 0], q: [6, 0, 0] },
        }),
      ).map((mark: IAutoMovieMark): string => mark.path), [
        "a/q/bone",
        "a/p/joint",
        "a/q/joint",
        "b/q/bone",
        "b/p/joint",
        "b/q/joint",
      ], "each body's marks under its own id");

    // 3. A missing segment.
    try {
      AutoMovieEnginePhysicalSkeleton.prepareMark([
        { id: "arm", profile: profile(["root", "mid"]) },
      ])(frame({ arm: { root: [0, 0, 0] } }));
      assert.ok(false, "a missing segment is refused");
    } catch (error) {
      assert.ok(error instanceof Error && error.message.includes("arm/mid"), "a missing segment is refused naming it");
    }
  });
});
