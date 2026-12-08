import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../index";
import {
  FADE as HUMAN_SEGMENT_CLOCK_FADE,
} from "../internal/action-placement/human-segment-clock/FADE";
import {
  prepareReadHumanLimbSeed,
} from "../internal/body-kinematics/prepareReadHumanLimbSeed";
import {
  preparePosedHumanFrame,
} from "../internal/frame-composition/preparePosedHumanFrame";
import {
  prepareHumanLimbAt,
} from "../internal/limb-chain-placement/prepareHumanLimbAt";
import {
  settleHumanSegments,
} from "../internal/limb-swivel/settleHumanSegments";
import {
  prepareHumanLimbReference,
} from "../internal/mobility-aids/crutches/prepareHumanLimbReference";
import {
  composeHumanSegment,
} from "../internal/part-composition/composeHumanSegment";
import { humanFixture } from "../internal/test/human/fixtures/humanFixture";
import { preparedMotion } from "../internal/test/motions/preparedMotion";
import {
  indexHumanPerformanceView,
} from "../internal/test/motions/indexHumanPerformanceView";
import {
  standingPerformanceState,
} from "../internal/test/motions/standingPerformanceState";

describe("perform segment anchors", () => {
  /** Film seconds of the two anchors and the switch between the two holds. */
  const START: number = 1;

  const DURATION: number = 0.005;

  const END: number = START + DURATION;

  const MIDDLE: number = START + DURATION / 2;

  /** Swivel interpolation rounding, degrees. */
  const ROUNDING: number = 1e-9;

  /**
   * Placed segment preparation anchors the swivel of an arm carrying a hold.
   * The 5 ms action has only its start and end anchors.
   *
   * Scenarios:
   *
   * 1. Read the segment before preparation, then prepare it without a hold.
   *    Neither state has anchors.
   * 2. Give the right arm two nearby swivels on the same branch. Its prepared
   *    swivel follows the rest-to-rest quintic between the two fits.
   * 3. Start with the elbow bent in extension on a rig that admits it. Bring the
   *    arm to full reach, where the hinge roots merge. Read each branch on its
   *    side of the midpoint.
   * 4. Give only the first anchor a carry. Its seed remains available on the
   *    second half, where the nearest anchor has no fit.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names absent preparation, the carry requirement, the same-branch blend, the branch change and the single available fit.
   * @evidence contracts/development/testing.md#behavioral-verification Runs placed segment preparation with typed holds and reads its resulting right-arm anchors. The anchor inputs are real limb fits of prepared posture and carry data.
   * @evidence contracts/development/testing.md#independent-expectations The direct endpoint fits give the angles independently of the anchor reader. A rest-to-rest quintic covers 53/512 of the swivel turn at one quarter and half at the midpoint. Elbow extension selects the negative hinge root before full reach merges both roots into branch zero. A missing fit leaves the earlier seed as the sole candidate.
   */
  test("Placed segment preparation anchors the swivel of an arm carrying a hold", async () => {
    const { state, context } = await standingPerformanceState();
    const source = state.people[0]!;
    const fixture = await humanFixture("m-average");
    // A bidirectional hinge gives the negative root a legal bent pose.
    const body = AutoMovieMotionHumanBody.create(
      {
        ...fixture.skeleton,
        bones: fixture.skeleton.bones.map((bone) =>
          bone.bone === "rightLowerArm"
            ? {
                ...bone,
                constraint: {
                  ...AutoMovieEngineDefaultHumanoidRom.rightLowerArm!,
                  flexion: { min: -30, max: 150 },
                },
              }
            : bone,
        ),
      },
      fixture.profile,
      fixture.anthropometry,
    );
    const posed = preparePosedHumanFrame(body);
    const bones = body.poseResolution.prepareBones([
      "chest",
      "rightUpperArm",
      "rightLowerArm",
      "rightHand",
    ]).map;
    const reference = prepareHumanLimbReference("rightArm");
    const posture: IAutoMovieMotionHumanPosture = {
      ...source.initial,
      joints: {
        ...source.initial.joints,
        rightUpperArm: [0, 90, 0],
        rightLowerArm: [25, 0, 0],
        rightHand: [0, 0, 0],
      },
      limbs: {},
    };

    function pose(flexion: number): IAutoMoviePose {
      return posed({
        ...posture,
        joints: { ...posture.joints, rightLowerArm: [flexion, 0, 0] },
      });
    }

    function carry(
      arm: IAutoMoviePose,
      extension: number = 0,
    ): IAutoMovieMotionHumanSegment.ICarry {
      const at = bones(arm);
      const chest: IAutoMovieResolvedBone = at[AutoMovieEngineBoneIndex.chest]!;
      const shoulder = at[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
      const elbow = at[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
      const hand: IAutoMovieResolvedBone = at[AutoMovieEngineBoneIndex.rightHand]!;
      const inverse = AutoMovieEngineQuaternion.inverse(chest.worldRotation);
      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, chest.worldPosition),
        );
      }
      const point: IAutoMovieVector3 =
        extension === 0
          ? hand.worldPosition
          : AutoMovieEngineVector3.add(
              hand.worldPosition,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.subtract(hand.worldPosition, shoulder),
                ),
                extension,
              ),
            );
      return {
        frame: "chest",
        position: local(point),
        elbow: local(elbow),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, hand.worldRotation),
        reference: reference(arm),
        digits: {},
      };
    }

    function place(
      holds: IAutoMovieMotionHumanSegment.IHeld[],
    ): IAutoMovieMotionHumanSegment.IPerson {
      const segment: IAutoMovieMotionHumanSegment = {
        ...source.segments[0]!,
        context: { ...context, body, offset: START },
        offset: START,
        entryTime: START,
        end: END,
        anchors: undefined,
        prepare: undefined,
        motion: {
          ...preparedMotion.of([
            {
              type: "posture",
              name: "carrier",
              slot: 0,
              over: false,
              start: 0,
              end: DURATION,
              channels: ["root", "trunk", "rightArm"],
              driven: [],
              read: () => posture,
            },
          ]),
          end: DURATION,
        },
      };
      const person: IAutoMovieMotionHumanSegment.IPerson = {
        ...source,
        performer: { ...source.performer, body },
        entered: undefined,
        segments: [segment],
        holds,
      };
      segment.composed = composeHumanSegment(person, segment);
      return person;
    }

    function prepare(
      person: IAutoMovieMotionHumanSegment.IPerson,
    ): IAutoMovieMotionHumanSegment {
      settleHumanSegments(
        indexHumanPerformanceView({ ...state, people: [person], props: [], strikes: [] }),
      );
      return person.segments[0]!;
    }

    function hold(
      value: IAutoMovieMotionHumanSegment.ICarry,
      early: boolean,
    ): IAutoMovieMotionHumanSegment.IHeld {
      return {
        side: "right",
        prop: early ? "first" : "second",
        fingers: {},
        carry: value,
        ...(early
          ? { start: 0, end: MIDDLE - HUMAN_SEGMENT_CLOCK_FADE, riding: true }
          : { start: MIDDLE, end: Infinity }),
      };
    }

    assert.ok(prepare(place([])).anchors === undefined, "a prepared carrier with no holds has no anchor reader");

    const bent: IAutoMoviePose = pose(25);
    const first: IAutoMovieMotionHumanSegment.ICarry = carry(bent);
    const at = bones(bent);
    const goal = {
      point: at[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      bend: at[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
    };
    const bentSeed = prepareReadHumanLimbSeed(body, "rightArm")(bent)!;
    const turned = prepareHumanLimbAt(body, "rightArm")(bent, goal)(
      goal.point,
      bentSeed.swivel + 0.5,
      bentSeed.branch,
    )!;
    const same = place([hold(first, true), hold(carry(turned.pose), false)]);
    assert.ok(same.segments[0]!.anchors === undefined, "a carrier with holds has no anchor reader before preparation");
    const leaf = same.segments[0]!.composed.leaf;
    const initial = leaf(START).fits;
    const from: IAutoMovieSwivelSeed = initial.carried.rightArm!;
    const to: IAutoMovieSwivelSeed = leaf(END, {
      fits: initial,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
    }).fits.carried.rightArm!;
    const turn: number = AutoMovieEngineMath.wrapDegrees(to.swivel - from.swivel);
    assert.ok(from.branch === to.branch && Math.abs(turn) > 0.1, "the endpoint fits differ on one branch");
    const sameAnchors = prepare(same).anchors!;
    for (const [u, share] of [
      [0, 0],
      [0.25, 53 / 512],
      [0.5, 0.5],
      [1, 1],
    ] as const) {
      const seed = sameAnchors(START + u * DURATION).carried.rightArm!;
      assert.ok(seed.branch === from.branch &&
          nclose(
            AutoMovieEngineMath.wrapDegrees(seed.swivel - from.swivel),
            share * turn,
            ROUNDING,
          ), `the swivel lies on the rest-to-rest quintic at share ${u}`);
    }

    const different = place([
      hold(carry(pose(-5)), true),
      // 0.1 mm past full extension collapses the two roots and is within the
      // carrying hand's 1 mm position tolerance.
      hold(carry(pose(0), 0.0001), false),
    ]);
    const branch = prepare(different).anchors!;
    const early = branch(START).carried.rightArm!;
    const late = branch(END).carried.rightArm!;
    assert.deepStrictEqual([
        early.branch,
        branch(1.002).carried.rightArm?.branch,
        branch(1.004).carried.rightArm?.branch,
        late.branch,
      ], [1, 1, 0, 0], "the nearest anchor supplies the branch on either half");
    assert.ok(nclose(branch(1.002).carried.rightArm!.swivel, early.swivel, ROUNDING) &&
        nclose(branch(1.004).carried.rightArm!.swivel, late.swivel, ROUNDING), "the selected branch keeps its own anchor's swivel");

    const single = place([hold(first, true)]);
    assert.ok(single.segments[0]!.composed.leaf(END).fits.carried.rightArm === undefined, "the ending anchor has no carrying fit");
    const only = prepare(single).anchors!(1.004).carried.rightArm!;
    assert.ok(only.branch === from.branch && nclose(only.swivel, from.swivel, ROUNDING), "the one available seed spans the empty half");
  });
});
