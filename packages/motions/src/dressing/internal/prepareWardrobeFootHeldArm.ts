import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { HumanArmMirror } from "../../posture/internal/HumanArmMirror";
import {
  prepareHumanArmTrajectoryContactCircle,
} from "../../posture/internal/prepareHumanArmTrajectoryContactCircle";
import {
  prepareHumanArmTrajectoryContext,
} from "../../posture/internal/prepareHumanArmTrajectoryContext";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { prepareDecodeHumanArm } from "../../posture/internal/prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "../../posture/internal/prepareEncodeHumanArm";
import { mirrorHumanArmTrajectory } from "../../posture/internal/mirrorHumanArmTrajectory";
import { preparePlaceHumanArm } from "../../posture/internal/preparePlaceHumanArm";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";

/** Choose an actual cylinder hold on the fixed body's native elbow circle. */
export function prepareWardrobeFootHeldArm(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  previous?: IAutoMovieMotionHumanArmClearance.IArm,
) => IWardrobeFootHeldArm | undefined {
  const left: boolean = hand === "left";
  const angles = prepareHumanArmAnglesAngles(hand);
  const context = prepareHumanArmTrajectoryContext(body, ["right"]);
  const readSeed = prepareReadHumanLimbSeed(body, `${hand}Arm`);
  const arm: readonly AutoMovieHumanoidBone[] = [
    `${hand}UpperArm`,
    `${hand}LowerArm`,
    `${hand}Hand`,
  ];
  return (pose, goal, previous) => {
    if (
      goal.contact === undefined ||
      goal.rotation === undefined ||
      goal.freedom === undefined
    )
      return undefined;
    const base = { pose, others: [] };
    const rest = angles(pose);
    const site = {
      point: AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
      ),
      contact: goal.contact,
      rotation: goal.rotation,
      freedom: goal.freedom,
      disc: 0,
    };
    const problem: HumanArmTrajectory.IProblem = {
      body,
      times: [0, 1, 2],
      bases: [base, base, base],
      arms: [{ side: hand, rest, sites: [undefined, site, undefined] }],
      ratio: () => 1,
    };
    const c = context({
      ...(left ? mirrorHumanArmTrajectory(problem) : problem),
      still: true,
    });
    const setup = c.setups[0]!;
    const initial = c.rest[0]!;
    const reference = previous === undefined
      ? initial
      : prepareEncodeHumanArm(setup)(previous);
    const circle = prepareHumanArmTrajectoryContactCircle(c, 0, 1);
    const nearby = circle(reference);
    const rivals = nearby.length === 0 && reference !== initial
      ? circle(initial)
      : nearby;
    let chosen: number[] | undefined;
    let closest: number = Infinity;
    for (const rival of rivals) {
      const cost: number = rival.reduce(
        (sum, value, index) => sum + (value - reference[index]!) ** 2,
        0,
      );
      if (cost < closest) {
        chosen = rival;
        closest = cost;
      }
    }
    if (chosen === undefined) return undefined;
    const held = prepareDecodeHumanArm(setup)(chosen);
    const placed = preparePlaceHumanArm(setup, false)(c.frames[0]![1]!)(chosen);
    const solved: IAutoMoviePose = {
      ...pose,
      joints: [
        ...pose.joints.filter(({ bone }) => !arm.includes(bone)),
        ...[held.upper, held.lower, held.hand].map(
          ([flexion, abduction, twist], index) => ({
            bone: arm[index]!, flexion, abduction, twist,
          }),
        ),
      ],
    };
    const seed = readSeed(solved);
    if (seed === null) return undefined;
    return {
      pose: solved,
      angles: held,
      seed,
      wrist: {
        point: left ? HumanArmMirror.flip(placed.wrist) : placed.wrist,
        rotation: left ? HumanArmMirror.turn(placed.hand) : placed.hand,
      },
      elbow: left ? HumanArmMirror.flip(placed.elbow) : placed.elbow,
    };
  };
}

interface IWardrobeFootHeldArm {
  pose: IAutoMoviePose;
  angles: IAutoMovieMotionHumanArmClearance.IArm;
  seed: IAutoMovieSwivelSeed;
  wrist: IAutoMovieMotionHumanHand.IWrist;
  elbow: IAutoMovieVector3;
}
