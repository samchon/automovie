import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { planWalk } from "../../internal/gait-admission/planWalk";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";

/*
 * One step of a long insertion's stance along the bore's line: the walk law's
 * own plan from the stance it leaves to the one it reaches, the body keeping
 * its heading (`IAutoMovieMotionHumanWalkParams.facing`) and its arms to the
 * insertion. The entry is the act's own, carried to the stance left as
 * `HumanSupportStep` carries a walk onto its support's frame: its posture, pose
 * root and feet moved along the line, at rest; after an earlier step it stands
 * on the legs that step's walk ended on (`standing`), since a walk ends on its
 * own gait's stance, not on the entry's.
 * Parameter context: The operation's context.
 * Parameter toward: The unit horizontal line the stance moves along.
 * Parameter from: The stance left, metres along the line from the entry's.
 * Parameter to: The stance reached, metres along the line from the entry's.
 * Parameter ended: The posture the previous step's walk ended on; none for the
 * first step.
 * Returns: The walk's plan, from its own second 0.
 */
export function operateLongInsertStep(
  context: IAutoMovieMotionHumanActionContext<object>,
  toward: IAutoMovieVector3,
  from: number,
  to: number,
  ended?: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanActionPlan {
  const carry: IAutoMovieMotionHumanSupportCarry.ICarry =
    operateLongInsertStep.stance(toward, from);
  const entry: IAutoMovieMotionHumanEntryState = context.entry;
  // Each foot where the previous walk put it down, else the entry's carried.
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanEntryState.IFoot {
    const leg: IAutoMovieHumanLimbGoal | undefined =
      side === "left" ? ended?.limbs.leftLeg : ended?.limbs.rightLeg;
    return {
      ...entry.feet[side],
      ankle: leg?.point ?? carry.point(entry.feet[side].ankle),
      rotation: leg?.rotation ?? entry.feet[side].rotation,
    };
  }
  const moved: IAutoMovieMotionHumanEntryState = {
    ...entry,
    velocity: { ...entry.velocity, linear: { x: 0, y: 0, z: 0 } },
    posture: operateLongInsertStep.standing(entry.posture, toward, from, ended),
    pose:
      entry.pose.root === undefined || entry.pose.root === null
        ? entry.pose
        : {
            ...entry.pose,
            root: {
              ...entry.pose.root,
              translation: carry.point(entry.pose.root.translation),
            },
          },
    feet: { left: foot("left"), right: foot("right") },
  };
  const root: IAutoMovieVector3 = operateLongInsertStep
    .stance(toward, to)
    .point(entry.posture.root);
  const floor: number =
    Math.min(moved.feet.left.ankle.y, moved.feet.right.ankle.y) -
    context.body.measure.ankleHeight;
  const params: IAutoMovieMotionHumanWalkParams = {
    to: { x: root.x, y: floor, z: root.z },
    face: entry.posture.yaw,
    facing: { type: "yaw", yaw: entry.posture.yaw },
    armSwing: 0,
  };
  return planWalk({ ...context, params, entry: moved });
}

/*
 * The stance carry of operateLongInsertStep.
 */
export namespace operateLongInsertStep {
  /*
   * The translation that carries the entry's stance a distance along the line.
   * Parameter toward: The unit horizontal line.
   * Parameter x: Metres along it.
   * Returns: The carry.
   */
  export function stance(
    toward: IAutoMovieVector3,
    x: number,
  ): IAutoMovieMotionHumanSupportCarry.ICarry {
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(toward, x);
    return {
      point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(p, shift),
      turn: { x: 0, y: 0, z: 0, w: 1 },
      yaw: 0,
    };
  }

  /*
   * The entry's posture carried to a stance, standing on the legs a step's walk
   * ended on: its root, its leg goals and the hips' and toes' joints, since a
   * walk ends on its own gait's stance; the arms and the trunk stay the
   * entry's, carried.
   * Parameter posture: The entry's posture.
   * Parameter toward: The unit horizontal line.
   * Parameter x: Metres along it.
   * Parameter ended: The posture the last walk ended on; the carried entry alone
   * when absent.
   * Returns: The standing posture.
   */
  export function standing(
    posture: IAutoMovieMotionHumanPosture,
    toward: IAutoMovieVector3,
    x: number,
    ended?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    const carried: IAutoMovieMotionHumanPosture = HumanSupportCarry.posture(
      stance(toward, x),
      posture,
    );
    if (ended === undefined) return carried;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...carried.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...carried.joints,
    };
    if (ended.limbs.leftLeg !== undefined) limbs.leftLeg = ended.limbs.leftLeg;
    if (ended.joints.leftToes !== undefined)
      joints.leftToes = ended.joints.leftToes;
    if (ended.limbs.rightLeg !== undefined)
      limbs.rightLeg = ended.limbs.rightLeg;
    if (ended.joints.rightToes !== undefined)
      joints.rightToes = ended.joints.rightToes;
    if (ended.joints.hips !== undefined) joints.hips = ended.joints.hips;
    return { ...carried, root: ended.root, limbs, joints };
  }

  /*
   * The finger joints a posture holds in both hands, for a walk spliced into an
   * act whose hands keep their grips: the walk shapes its hands relaxed.
   * Returns: The reader of the finger and thumb joints a posture holds.
   */
  export function prepareGrips(): (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture["joints"] {
    const bones: readonly string[] = HumanHand.SIDES.flatMap(
      (hand: (typeof HumanHand.SIDES)[number]): string[] =>
        Object.keys(HumanHandShape(hand, "relaxed")),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture["joints"] => {
      const joints: Record<
        string,
        IAutoMovieMotionHumanPosture["joints"]["hips"]
      > = {};
      const heldJoints: Readonly<typeof joints> = posture.joints;
      for (const bone of bones) {
        const held: readonly [number, number, number] | undefined =
          heldJoints[bone];
        if (held !== undefined) joints[bone] = held;
      }
      return joints;
    };
  }
}
