import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";
import { prepareHumanLimbFit } from "../../limb-chain-placement/prepareHumanLimbFit";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { LimbReach } from "./LimbReach";
import { solveLimbReach } from "./solveLimbReach";

describe("solveLimbReach", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);

  interface ISolved {
    workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace;
    reach: LimbReach;
  }
  interface ILimb {
    chain: IAutoMoviePlantChain;
    root: IAutoMovieVector3;
    length: number;
    solve(goal: IAutoMovieHumanLimbGoal): ISolved;
  }
  function limbOf(limb: AutoMovieHumanLimb): ILimb {
    const chain: IAutoMoviePlantChain = humanLimbChain(limb);
    function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
    }
    const fit: ReturnType<typeof prepareHumanLimbFit> = prepareHumanLimbFit(
      body,
      chain,
    );
    return {
      chain,
      root: at(chain.upper),
      length:
        AutoMovieCoreVector3.distance(at(chain.upper), at(chain.lower)) +
        AutoMovieCoreVector3.distance(at(chain.lower), at(chain.effector)),
      solve: (goal: IAutoMovieHumanLimbGoal): ISolved => {
        const workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace =
          fit(pose, goal, undefined, undefined, bones);
        return { workspace, reach: solveLimbReach(workspace, goal.point) };
      },
    };
  }
  /** A goal a share of the limb's length away, in a direction from its root. */
  function goalAt(
    limb: ILimb,
    direction: IAutoMovieVector3,
    share: number,
    pole: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal {
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      limb.root,
      AutoMovieCoreVector3.normalize(direction),
      share * limb.length,
    );
    return { point, bend: AutoMovieCoreVector3.add(limb.root, pole) };
  }

  // Elbows hang down and back, knees point forward.
  const limbs: readonly {
    limb: AutoMovieHumanLimb;
    pole: IAutoMovieVector3;
    directions: readonly IAutoMovieVector3[];
  }[] = [
    {
      limb: "rightArm",
      pole: { x: -0.2, y: -0.6, z: -0.2 },
      directions: [
        { x: 0, y: -0.2, z: 1 },
        { x: -0.4, y: -0.6, z: 0.8 },
        { x: -0.3, y: 0.3, z: 1 },
      ],
    },
    {
      limb: "leftLeg",
      pole: { x: 0, y: -0.2, z: 1 },
      directions: [
        { x: 0, y: -1, z: 0.1 },
        { x: 0.1, y: -1, z: 0.4 },
        { x: 0, y: -1, z: -0.2 },
      ],
    },
  ];

  test.each(limbs)(
    "the $limb's end lands on every target inside its reach",
    ({ limb, pole, directions }) => {
      const chain: ILimb = limbOf(limb);
      for (const direction of directions)
        for (const share of [0.6, 0.8, 0.95]) {
          const goal: IAutoMovieHumanLimbGoal = goalAt(
            chain,
            direction,
            share,
            pole,
          );
          const { workspace, reach }: ISolved = chain.solve(goal);
          assert.equal(reach.type, "reached");
          if (reach.type !== "reached") continue;
          const end: IAutoMovieChainBone = workspace.effector(reach.pose);
          assert.ok(
            AutoMovieCoreVector3.distance(end.worldPosition, goal.point) < 1e-3,
          );
        }
    },
  );

  test.each(limbs)(
    "the $limb bends toward its pole where its ranges allow it",
    ({ limb, pole, directions }) => {
      const chain: ILimb = limbOf(limb);
      const goal: IAutoMovieHumanLimbGoal = goalAt(
        chain,
        directions[0]!,
        0.8,
        pole,
      );
      const { reach }: ISolved = chain.solve(goal);
      assert.equal(reach.type, "reached");
      if (reach.type !== "reached") return;
      const middle: IAutoMovieVector3 = body.poseResolution.resolveMap(
        reach.pose,
      )[AutoMovieCoreBoneIndex[chain.chain.lower]]!.worldPosition;
      const line: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(goal.point, chain.root),
      );
      function aside(from: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieCoreVector3.normalize(
          AutoMovieCoreVector3.addScaled(
            from,
            line,
            -AutoMovieCoreVector3.dot(from, line),
          ),
        );
      }
      const cosine: number = AutoMovieCoreVector3.dot(
        aside(pole),
        aside(AutoMovieCoreVector3.subtract(middle, chain.root)),
      );
      // The middle joint leaves the pole's half plane by the reported turn only.
      assert.ok(
        Math.abs((Math.acos(Math.min(1, cosine)) * 180) / Math.PI - reach.turn) <
          0.05,
      );
    },
  );

  test.each(limbs)(
    "a target past the $limb refuses with the distance that is missing",
    ({ limb, pole, directions }) => {
      const chain: ILimb = limbOf(limb);
      const { reach }: ISolved = chain.solve(
        goalAt(chain, directions[0]!, 1.25, pole),
      );
      assert.equal(reach.type, "reach");
      if (reach.type !== "reach") return;
      assert.ok(reach.missing >= 0.25 * chain.length - 1e-3);
      assert.ok(reach.missing < 0.3 * chain.length);
    },
  );

  test("the hand takes the asked rotation, and no admitted turn lies nearer the pole", () => {
    const chain: ILimb = limbOf("rightArm");
    const { pole, directions } = limbs[0]!;
    const base: IAutoMovieHumanLimbGoal = goalAt(
      chain,
      directions[0]!,
      0.75,
      pole,
    );
    const plain: ISolved = chain.solve(base);
    assert.equal(plain.reach.type, "reached");
    if (plain.reach.type !== "reached") return;
    const held: IAutoMovieQuaternion = plain.workspace.effector(
      plain.reach.pose,
    ).worldRotation;
    const about: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle(
        AutoMovieCoreVector3.normalize(directions[0]!),
      );
    let reached: number = 0;
    for (const degrees of [-60, -30, 0, 30, 60]) {
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        about(degrees),
        held,
      );
      const { workspace, reach }: ISolved = chain.solve({ ...base, rotation });
      const props = { ...workspace.chain.props, target: base.point };
      // Every whole degree that a placement proves legal, read without the arcs.
      let nearest: number = Infinity;
      for (const { branch, pole: desired, shortfall } of workspace.placer.admitted(
        props,
      )) {
        if (shortfall > 1e-9) continue;
        for (let turn: number = -180; turn <= 180; ++turn) {
          const placed = workspace.placer.place(props, desired + turn, branch)!;
          const end: IAutoMovieChainBone = workspace.effector(placed.pose);
          if (
            AutoMovieCoreVector3.distance(end.worldPosition, base.point) <
              1e-6 &&
            AutoMovieCoreQuaternion.angle(end.worldRotation, rotation) < 1e-6
          )
            nearest = Math.min(nearest, Math.abs(turn));
        }
      }
      if (reach.type === "reached") {
        ++reached;
        assert.ok(reach.rotation <= 0.01);
        assert.ok(reach.turn <= nearest + 0.01);
      } else assert.equal(nearest, Infinity);
    }
    assert.ok(reached > 0);
  });

  test("a hand turned past its wrist refuses with the joint, not the distance", () => {
    const chain: ILimb = limbOf("rightArm");
    const { pole, directions } = limbs[0]!;
    const goal: IAutoMovieHumanLimbGoal = goalAt(
      chain,
      directions[0]!,
      0.95,
      pole,
    );
    const plain: ISolved = chain.solve(goal);
    assert.equal(plain.reach.type, "reached");
    if (plain.reach.type !== "reached") return;
    // Fingers pointing back along the arm need a wrist bent half a turn.
    const { reach }: ISolved = chain.solve({
      ...goal,
      rotation: AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180),
        plain.workspace.effector(plain.reach.pose).worldRotation,
      ),
    });
    assert.equal(reach.type, "range");
    if (reach.type === "range")
      assert.ok(["rightHand", "rightLowerArm"].includes(reach.bone));
  });
});
