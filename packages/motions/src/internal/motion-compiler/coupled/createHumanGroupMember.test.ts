import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { narrowHumanBody } from "../../body-kinematics/narrowHumanBody";
import { prepareHumanJointRom } from "../../body-kinematics/prepareHumanJointRom";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupSolution } from "./IMotionGroupSolution";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { createHumanGroupMember } from "./createHumanGroupMember";
import { solveMotionGroup } from "./solveMotionGroup";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieCoreQuaternion.identity(),
};

const ARM: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "angle", bone: "rightUpperArm", axis: 0 },
  { kind: "angle", bone: "rightUpperArm", axis: 1 },
  { kind: "angle", bone: "rightUpperArm", axis: 2 },
  { kind: "angle", bone: "rightLowerArm", axis: 0 },
  { kind: "angle", bone: "rightLowerArm", axis: 2 },
  { kind: "angle", bone: "rightHand", axis: 0 },
  { kind: "angle", bone: "rightHand", axis: 1 },
];

describe("createHumanGroupMember", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  function stand(
    over: Partial<IAutoMovieMotionHumanPosture> = {},
  ): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0.95, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {
        rightUpperArm: [40, 15, 5],
        rightLowerArm: [50, 0, 10],
      },
      limbs: {},
      ...over,
    };
  }

  test("moves a bone as its twists say", () => {
    const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
      { kind: "place", axis: "x" },
      { kind: "heading", axis: "yaw" },
      { kind: "heading", axis: "pitch" },
      { kind: "angle", bone: "chest", axis: 0 },
      ...ARM,
    ];
    const { member, start }: ReturnType<typeof createHumanGroupMember> =
      createHumanGroupMember(body, stand({ yaw: 30 }), variables);
    const twists: ReturnType<IMotionGroupMember.IPlacement["twists"]> = member
      .place(start)
      .twists("rightHand");
    variables.forEach((_: unknown, variable: number): void => {
      const [before, after] = [-STEP, STEP].map(
        (step: number): IAutoMovieVector3 =>
          member
            .place(
              start.map((value: number, i: number): number =>
                i === variable ? value + step : value,
              ),
            )
            .frame("rightHand").position,
      ) as [IAutoMovieVector3, IAutoMovieVector3];
      const { angular, linear }: IMotionGroupMember.ITwist = twists[variable]!;
      const velocity: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.cross(
          angular,
          member.place(start).frame("rightHand").position,
        ),
        linear,
      );
      const moved: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(after, before),
        1 / (2 * STEP),
      );
      assert.ok(AutoMovieCoreVector3.distance(moved, velocity) < 1e-5);
    });
    assert.deepEqual(
      member
        .place(start)
        .twists("leftHand")
        .slice(4)
        .filter((twist) => twist !== null),
      [],
    );
  });

  test("joins two people's hands within every joint's range", () => {
    // They face each other over +Z, as for a handshake.
    const people: readonly ReturnType<typeof createHumanGroupMember>[] = [
      stand({ root: { x: 0, y: 0.95, z: -0.45 } }),
      stand({ root: { x: 0, y: 0.95, z: 0.45 }, yaw: 180 }),
    ].map((posture: IAutoMovieMotionHumanPosture) =>
      createHumanGroupMember(body, posture, ARM),
    );
    const [own, other]: readonly IMotionGroupTerm.ILink[] = people.map(
      (_: unknown, member: number): IMotionGroupTerm.ILink => ({
        type: "link",
        member,
        link: "rightHand",
        offset: IDENTITY,
      }),
    );
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members: people.map(({ member }) => member),
      start: [people.map(({ start }) => start)],
      terms: [
        {
          type: "pose",
          role: "constraint",
          path: "contacts[0]",
          first: 0,
          last: 0,
          source: own!,
          target: other!,
          weights: [1, 1, 1, 0, 0, 0],
        },
      ],
    });
    assert.deepEqual(violations, []);
    const [left, right] = people.map(
      ({ member }, i: number): IAutoMovieVector3 =>
        member.place(values[0]![i]!).frame("rightHand").position,
    ) as [IAutoMovieVector3, IAutoMovieVector3];
    assert.ok(AutoMovieCoreVector3.distance(left, right) < 1e-3);
    people.forEach(({ write }, i: number): void => {
      const { joints }: IAutoMovieMotionHumanPosture = write(values[0]![i]!);
      for (const bone of [
        "rightUpperArm",
        "rightLowerArm",
        "rightHand",
      ] as const satisfies readonly AutoMovieHumanoidBone[])
        assert.ok(prepareHumanJointRom(body)(bone)(joints[bone]!) < 1e-2);
    });
  });

  test("holds the elbow to a narrowed range and says what it misses", () => {
    const narrow: IAutoMovieMotionHumanBody = narrowHumanBody(body, {
      rightLowerArm: {
        flexion: { minimum: 0, maximum: 60 },
        abduction: { minimum: 0, maximum: 0 },
        twist: { minimum: -90, maximum: 90 },
      },
    });
    // The bent hand of the unnarrowed body, which an elbow at 60 cannot reach.
    const bent: IAutoMovieMotionHumanPosture = stand({
      joints: { rightUpperArm: [40, 15, 5], rightLowerArm: [140, 0, 0] },
    });
    const whole: ReturnType<typeof createHumanGroupMember> =
      createHumanGroupMember(body, bent, ARM);
    const goal: IAutoMovieRigidTransform = whole.member
      .place(whole.start)
      .frame("rightHand");
    const { member, start, write }: ReturnType<typeof createHumanGroupMember> =
      createHumanGroupMember(narrow, stand(), ARM);
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members: [member],
      start: [[start]],
      terms: [
        {
          type: "pose",
          role: "constraint",
          path: "operands[0]",
          first: 0,
          last: 0,
          source: {
            type: "link",
            member: 0,
            link: "rightHand",
            offset: IDENTITY,
          },
          target: { type: "given", at: () => goal },
          weights: [1, 1, 1, 0, 0, 0],
        },
      ],
    });
    const { joints }: IAutoMovieMotionHumanPosture = write(values[0]![0]!);
    assert.ok(joints.rightLowerArm![0] <= 60 + 1e-9);
    assert.deepEqual(
      violations.map(({ path }) => path),
      ["operands[0]"],
    );
    assert.ok(
      violations[0]!.amount >=
        AutoMovieCoreVector3.length(
          AutoMovieCoreRigidTransform.prepareRelative(goal)(
            member.place(values[0]![0]!).frame("rightHand"),
          ).position,
        ) -
          1e-9,
    );
  });
});

const STEP: number = 1e-5;
