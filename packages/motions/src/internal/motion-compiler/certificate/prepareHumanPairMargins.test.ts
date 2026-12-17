import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRandom,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedLimbTrack } from "../../test/motions/preparedLimbTrack";
import type { IHumanPairState } from "./IHumanPairState";
import type { IMotionHumanPair } from "./IMotionHumanPair";
import { prepareHumanPairMargins } from "./prepareHumanPairMargins";
import { prepareHumanPairState } from "./prepareHumanPairState";

/** Ten micrometers, above the distance solver's own rounding. */
const ROUNDING: number = 1e-5;

describe("prepareHumanPairMargins", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("bounds every gap change that dense sampling observes under joint tracks", () => {
    const random = draws("00000000000000a1");
    const bend = (bone: AutoMovieHumanoidBone, degrees: number) =>
      prepareHumanJointTrack({
        bone,
        start: 0,
        end: 1,
        blend: "replace",
        angles: [0, 0.4, 1].map((time) => ({
          type: "pass" as const,
          time,
          value: {
            x: random() * degrees,
            y: random() * degrees * 0.3,
            z: 0,
          },
        })),
      });
    observe(
      [
        bend("spine", 10),
        bend("leftUpperArm", 40),
        bend("leftLowerArm", 60),
        bend("rightUpperArm", 40),
        bend("rightIndexProximal", 50),
        bend("rightMiddleProximal", 50),
      ],
      [
        ["leftHand", "hips"],
        ["leftLowerArm", "chest"],
        ["leftHand", "rightHand"],
        ["rightIndexProximal", "rightMiddleProximal"],
      ],
      random,
    );
  });

  test("bounds every gap change under a closed arm, its pivot and its wrist", () => {
    const random = draws("00000000000000b2");
    const context = motionActionContext(body, {});
    const wrist =
      body.poseResolution.resolveMap(context.entry.pose)[
        AutoMovieCoreBoneIndex.rightHand
      ]!;
    const { x, y, z, w } = wrist.worldRotation;
    const vector = (
      at: IAutoMovieVector3,
      size: number,
    ): IAutoMovieMotionHumanPreparedCurve =>
      prepareHumanCurve({
        type: "vector",
        keys: [0, 0.5, 1].map((time) => ({
          type: "pass" as const,
          time,
          value: {
            x: at.x + random() * size,
            y: at.y + (random() + 1) * size,
            z: at.z + (random() + 2) * size,
          },
        })),
      });
    const arm = {
      ...preparedLimbTrack("rightArm", 0, 1),
      position: vector(wrist.worldPosition, 0.06),
      rotation: {
        times: [0, 1],
        width: 4 as const,
        degree: 1 as const,
        coefficients: [0, 0.2, 0, -0.1, 0, 0.1],
        origins: [x, y, z, w],
      },
    };
    const pairs: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][] = [
      ["rightHand", "hips"],
      ["rightLowerArm", "chest"],
      ["rightUpperArm", "leftHand"],
      ["rightIndexProximal", "hips"],
    ];
    observe([arm], pairs, random);
    observe([{ ...arm, pivot: { x: 0, y: -0.05, z: 0.02 } }], pairs, random);
    observe(
      [{ ...arm, wrist: vector({ x: 0, y: 0, z: 0 }, 8) }],
      pairs,
      random,
    );
    const turning = (
      from: number,
      to: number,
    ): IAutoMovieMotionHumanPreparedCurve => ({
      times: [0, 1],
      width: 1,
      degree: 1,
      coefficients: [from, to - from],
    });
    observe(
      [{ ...arm, swivel: turning(0, 0.4), twist: turning(-0.3, 0.5) }],
      pairs,
      random,
    );
  });

  test("bounds a lifted leg that turns its knee's pole and its shin", () => {
    const random = draws("00000000000000f6");
    const foot = body.poseResolution.resolveMap(
      motionActionContext(body, {}).entry.pose,
    )[AutoMovieCoreBoneIndex.rightFoot]!;
    const { x, y, z } = foot.worldPosition;
    const turn = foot.worldRotation;
    const ramp = (
      from: number,
      to: number,
    ): IAutoMovieMotionHumanPreparedCurve => ({
      times: [0, 1],
      width: 1,
      degree: 1,
      coefficients: [from, to - from],
    });
    const leg = {
      ...preparedLimbTrack("rightLeg", 0, 1),
      position: prepareHumanCurve({
        type: "vector",
        keys: [0, 1].map((time) => ({
          type: "pass" as const,
          time,
          value: { x, y: y + 0.2 + 0.1 * time, z: z + 0.2 * time },
        })),
      }),
      rotation: {
        times: [0, 1],
        width: 4 as const,
        degree: 0 as const,
        coefficients: [0, 0, 0],
        origins: [turn.x, turn.y, turn.z, turn.w],
      },
      swivel: ramp(-0.1, 0.2),
      twist: ramp(-0.4, 0.4),
    };
    observe(
      [leg],
      [
        ["rightFoot", "hips"],
        ["rightLowerLeg", "hips"],
        ["rightLowerLeg", "leftLowerLeg"],
      ],
      random,
    );
  });

  test("bounds a hand drawn beyond its reach on a moving trunk", () => {
    const random = draws("00000000000000c3");
    const arm = stretched(1.25);
    const bend = prepareHumanJointTrack({
      bone: "chest",
      start: 0,
      end: 1,
      blend: "replace",
      angles: [0, 1].map((time) => ({
        type: "pass" as const,
        time,
        value: { x: time * 12, y: time * 5, z: 0 },
      })),
    });
    observe(
      [bend, arm],
      [
        ["rightHand", "hips"],
        ["rightLowerArm", "hips"],
        ["rightIndexProximal", "head"],
      ],
      random,
    );
  });

  test("bounds a hand held on the other, moving arm", () => {
    const random = draws("00000000000000d4");
    const carrier = prepareHumanJointTrack({
      bone: "leftUpperArm",
      start: 0,
      end: 1,
      blend: "replace",
      angles: [0, 0.5, 1].map((time) => ({
        type: "pass" as const,
        time,
        value: { x: 10 + random() * 12, y: random() * 4, z: 0 },
      })),
    });
    const resolved = body.poseResolution.resolveMap(
      motionActionContext(body, {}).entry.pose,
    );
    const hand = resolved[AutoMovieCoreBoneIndex.rightHand]!;
    const chest = resolved[AutoMovieCoreBoneIndex.leftLowerArm]!;
    // The place in the other forearm's frame where the hand now is.
    const held = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(chest.worldRotation),
      AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.add(hand.worldPosition, chest.worldPosition),
          0.5,
        ),
        chest.worldPosition,
      ),
    );
    const arm = {
      ...preparedLimbTrack("rightArm", 0, 1),
      on: "leftLowerArm" as const,
      position: {
        times: [0, 1],
        width: 3 as const,
        degree: 0 as const,
        coefficients: [held.x, held.y, held.z],
      },
    };
    observe(
      [carrier, arm],
      [
        ["rightHand", "hips"],
        ["rightLowerArm", "chest"],
      ],
      random,
    );
  });

  test("shrinks the bound with the span where the arm is straight", () => {
    for (const reach of [1, 1.25]) {
      const arm = stretched(reach);
      const pair: IMotionHumanPair[] = [place(["rightLowerArm", "hips"])];
      const [margin] = prepareHumanPairMargins(body, [arm], [], pair);
      const state: IHumanPairState = reader([arm], pair)(0.5);
      const travels: number[] = [1e-2, 1e-4, 1e-6, 1e-8].map((length) =>
        margin!.travel(state, 0.5, 0.5 + length),
      );
      for (const [i, travel] of travels.entries())
        if (i !== 0) assert.ok(travel < travels[i - 1]! / 5, `${travels}`);
      assert.ok(travels[3]! < 1e-3, `${travels}`);
    }
  });

  /** A right hand drawn sideways at a share of the arm's whole length. */
  function stretched(reach: number) {
    const resolved = body.poseResolution.resolveMap(
      motionActionContext(body, {}).entry.pose,
    );
    const shoulder =
      resolved[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
    const hand = resolved[AutoMovieCoreBoneIndex.rightHand]!;
    const { lowerOffset, effectorOffset } = body.chains.rightArm!;
    const length: number =
      reach *
      (AutoMovieCoreVector3.length(lowerOffset) +
        AutoMovieCoreVector3.length(effectorOffset));
    const line = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(hand.worldPosition, shoulder),
      ),
      length,
    );
    const { x, y, z, w } = hand.worldRotation;
    return {
      ...preparedLimbTrack("rightArm", 0, 1),
      position: prepareHumanCurve({
        type: "vector",
        keys: [0, 1].map((time) => ({
          type: "pass" as const,
          time,
          value: {
            x: shoulder.x + line.x,
            y: shoulder.y + line.y,
            z: shoulder.z + line.z + time * 0.2 * length,
          },
        })),
      }),
      rotation: {
        times: [0, 1],
        width: 4 as const,
        degree: 0 as const,
        coefficients: [0, 0, 0],
        origins: [x, y, z, w],
      },
    };
  }

  test("leaves a limb unbounded that another track overwrites or that starts inside the span", () => {
    const arm = preparedLimbTrack("rightArm", 0.5, 1);
    const bend = prepareHumanJointTrack({
      bone: "rightUpperArm",
      start: 0,
      end: 1,
      blend: "add",
      angles: [{ type: "stop", time: 0, value: { x: 5, y: 0, z: 0 } }],
    });
    const pair: IMotionHumanPair[] = [place(["rightHand", "hips"])];
    const state: IHumanPairState = reader([], pair)(0.5);
    const [late] = prepareHumanPairMargins(body, [arm], [], pair);
    assert.equal(late!.travel(state, 0, 1), Infinity);
    const [over] = prepareHumanPairMargins(body, [arm, bend], [], pair);
    assert.equal(over!.travel(state, 0.5, 1), Infinity);
  });

  /** No sampled gap leaves another by more than the span's bound. */
  function observe(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    bones: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone][],
    random: () => number,
  ): void {
    const pairs: IMotionHumanPair[] = bones.map(place);
    const margins = prepareHumanPairMargins(body, tracks, [], pairs);
    const at = reader(tracks, pairs);
    let bounded: number = 0;
    let moved: number = 0;
    for (let round: number = 0; round < 40; ++round) {
      const length: number = 0.02 + 0.2 * Math.abs(random());
      const start: number = (1 - length) * Math.abs(random());
      const end: number = start + length;
      const times: number[] = Array.from(
        { length: 9 },
        (_, i) => start + (length * i) / 8,
      );
      const states: IHumanPairState[] = times.map(at);
      for (const [i, margin] of margins.entries())
        for (const [from, state] of states.entries()) {
          const travel: number = margin.travel(state, start, end);
          if (!Number.isFinite(travel)) continue;
          ++bounded;
          for (const [to, other] of states.entries()) {
            const change: number = Math.abs(
              margin.read(state, times[from]!) - margin.read(other, times[to]!),
            );
            moved = Math.max(moved, change);
            assert.ok(
              change <= travel + ROUNDING,
              `${bones[i]!.join(" ")} moved ${change} m over a bound of ${travel} m`,
            );
          }
        }
    }
    assert.ok(bounded > 500, `${bounded} bounded readings`);
    assert.ok(moved > 0.003, `${moved} m observed`);
  }

  function place([a, b]: readonly [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
  ]): IMotionHumanPair {
    const part = (bone: AutoMovieHumanoidBone): number =>
      body.colliders.segments.findIndex((segment) => segment.bone === bone);
    assert.ok(part(a) !== -1 && part(b) !== -1, `${a} ${b}`);
    return { part: part(a), other: part(b), overlap: 0 };
  }

  function reader(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    pairs: readonly IMotionHumanPair[],
  ): (time: number) => IHumanPairState {
    const { entry } = motionActionContext(body, {});
    const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...prepareHumanPart({ tracks }),
      end: 1,
      interrupts: {},
    });
    return prepareHumanPairState(
      body,
      new Set(pairs.flatMap(({ part, other }) => [part, other])),
      (time) => sample(time, [], undefined, entry.posture),
      AutoMovieMotionHumanPosture.prepareDisplay(body, entry.pose),
    );
  }
});

/** Draws from -1 to 1. */
function draws(seed: string): () => number {
  const random = AutoMovieCoreRandom.createRandom(seed);
  let index: number = 0;
  return (): number => random.float(index++) * 2 - 1;
}
