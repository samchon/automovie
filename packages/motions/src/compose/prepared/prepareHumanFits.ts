import { AutoMovieEngineBoneIndex, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { framePreparedGoal } from "../../perform/internal/framePreparedGoal";
import { solveHumanGoals } from "../../perform/internal/solveHumanGoals";
import { HUMAN_POSTURE_DIGITS } from "../../posture/internal/HUMAN_POSTURE_DIGITS";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { poseBones } from "../../posture/internal/poseBones";
import { readHumanDigitBones } from "../../posture/internal/readHumanDigitBones";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IHumanFitSample } from "./IHumanFitSample";
import type { IHumanFitted } from "./IHumanFitted";
import type { IHumanLimbSeeds } from "./IHumanLimbSeeds";
import { prepareHumanFitJoint } from "./prepareHumanFitJoint";
import { prepareHumanFitLimb } from "./prepareHumanFitLimb";
import { prepareHumanLimbSeeds } from "./prepareHumanLimbSeeds";

/*
 * What a placed act's goals close from, solved once: its goals are solved in
 * order at every frame of the act's grid and at each of its events and contact
 * boundaries, from the arms' swivel trajectory and the legs' chain
 * (`prepareHumanLimbSeeds`), and each limb's solution is kept about its goal's
 * own frame: where the end lies there, the swivel, the twist and the branch. A
 * solution is kept as a knot only where the knots beside it would miss it
 * (`prepareHumanFitLimb`). The toes and the digits keep their angles.
 *
 * Parameter act: The composed act with its goals open.
 * Returns: The curves a read closes the goals from.
 */
export function prepareHumanFits(
  act: IHumanFitted,
): IAutoMovieMotionHumanPreparedFits {
  const seeds: IHumanLimbSeeds = prepareHumanLimbSeeds(act);
  const solved: readonly ISolved[] = instants(act).map(
    (seconds: number): ISolved => {
      const posture: IAutoMovieMotionHumanPosture = act.posture(seconds);
      return {
        seconds,
        posture,
        pose: solveHumanGoals(act.body, {
          posture,
          read: posture,
          limbs: posture.limbs,
          near: seeds.near(seconds),
          legs:
            seeds.legs !== undefined &&
            seeds.legs.from <= seconds &&
            seconds <= seeds.legs.to &&
            posture.limbs.leftLeg !== undefined &&
            posture.limbs.rightLeg !== undefined
              ? seeds.legs
              : undefined,
          replant: true,
        }).pose,
      };
    },
  );
  const samples: readonly (readonly (IHumanFitSample | undefined)[])[] =
    HUMAN_POSTURE_LIMBS.map(
      (limb: AutoMovieHumanLimb): readonly (IHumanFitSample | undefined)[] =>
        solved.map((each: ISolved): IHumanFitSample | undefined =>
          sampled(act.body, limb, each),
        ),
    );
  return {
    limbs: HUMAN_POSTURE_LIMBS.flatMap(
      (
        limb: AutoMovieHumanLimb,
        i: number,
      ): IAutoMovieMotionHumanPreparedFits.ILimb[] =>
        stretches(samples[i]!).map(
          (
            stretch: readonly IHumanFitSample[],
          ): IAutoMovieMotionHumanPreparedFits.ILimb =>
            prepareHumanFitLimb(act.body, limb, stretch),
        ),
    ),
    joints: [
      ...(["left", "right"] as const).flatMap(
        (side): IAutoMovieMotionHumanPreparedJoint[] =>
          prepareHumanFitJoint(
            `${side}Toes`,
            solved.map((each: ISolved) =>
              each.posture.limbs[`${side}Leg`] === undefined
                ? undefined
                : angles(each, `${side}Toes`),
            ),
            solved.map(({ seconds }: ISolved): number => seconds),
          ),
      ),
      ...HUMAN_POSTURE_DIGITS.flatMap(
        (digit): IAutoMovieMotionHumanPreparedJoint[] => {
          const side: "left" | "right" = digit.startsWith("left")
            ? "left"
            : "right";
          return readHumanDigitBones(side, digit.slice(side.length)).flatMap(
            (
              bone: AutoMovieHumanoidBone,
            ): IAutoMovieMotionHumanPreparedJoint[] =>
              prepareHumanFitJoint(
                bone,
                solved.map((each: ISolved) =>
                  each.posture.digits?.[digit] === undefined
                    ? undefined
                    : angles(each, bone),
                ),
                solved.map(({ seconds }: ISolved): number => seconds),
              ),
          );
        },
      ),
      // A limb whose chain has no hinge has no swivel: its joints are kept.
      ...HUMAN_POSTURE_LIMBS.flatMap(
        (
          limb: AutoMovieHumanLimb,
          i: number,
        ): IAutoMovieMotionHumanPreparedJoint[] =>
          joints(act.body, limb).flatMap(
            (
              bone: AutoMovieHumanoidBone,
            ): IAutoMovieMotionHumanPreparedJoint[] =>
              prepareHumanFitJoint(
                bone,
                solved.map((each: ISolved, k: number) =>
                  each.posture.limbs[limb] === undefined ||
                  samples[i]![k] !== undefined
                    ? undefined
                    : angles(each, bone),
                ),
                solved.map(({ seconds }: ISolved): number => seconds),
              ),
          ),
      ),
    ],
  };
}

/*
 * The act's goals solved at one second.
 */
interface ISolved {
  /* The second. */
  seconds: number;

  /* The posture with its goals open. */
  posture: IAutoMovieMotionHumanPosture;

  /* The pose that meets them. */
  pose: IAutoMoviePose;
}

/*
 * The act's seconds the goals are solved at, rising: its frame grid, its end,
 * its events and its contact boundaries.
 */
function instants(act: IHumanFitted): readonly number[] {
  return [
    ...Array.from(
      { length: Math.floor(act.duration / HUMAN_ARM_TRAJECTORY_STEP + 1e-9) + 1 },
      (_: unknown, k: number): number => k * HUMAN_ARM_TRAJECTORY_STEP,
    ),
    ...act.events.map(
      (event: IAutoMovieMotionEvent): number => event.share * act.duration,
    ),
    ...act.contacts.flatMap(
      (contact: IAutoMovieMotionHumanContactWindow): number[] => [
        contact.from * act.duration,
        contact.to * act.duration,
      ],
    ),
    act.duration,
  ]
    .map((seconds: number): number =>
      Math.min(act.duration, Math.max(0, seconds)),
    )
    .sort((a: number, b: number): number => a - b)
    .filter(
      (seconds: number, i: number, all: readonly number[]): boolean =>
        i === 0 || seconds - all[i - 1]! > 1e-9,
    );
}

/*
 * A limb's solution about its goal's frame; none where it has no goal, or its
 * chain no hinge.
 */
function sampled(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  { seconds, posture, pose }: ISolved,
): IHumanFitSample | undefined {
  const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
  if (goal === undefined) return undefined;
  const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(body, pose, limb);
  if (seed === null) return undefined;
  const bones: IAutoMovieResolvedBones = poseBones(body, pose);
  function frame(bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform {
    const placed = bones[AutoMovieEngineBoneIndex[bone]]!;
    return { position: placed.worldPosition, rotation: placed.worldRotation };
  }
  const chain = body.chains[limb]!;
  const local: IAutoMovieRigidTransform = framePreparedGoal(goal);
  const world: IAutoMovieRigidTransform =
    goal.on === undefined
      ? local
      : AutoMovieEngineRigidTransform.compose(frame(goal.on), local);
  return {
    seconds,
    parent: frame(chain.parent!),
    goal: world,
    end: AutoMovieEngineRigidTransform.relative(
      world,
      frame(chain.chain.effector),
    ),
    swivel: seed.swivel,
    twist: seed.twist ?? 0,
    branch: seed.branch,
    turned: goal.rotation !== undefined,
    on: goal.on,
    joints: joints(body, limb).map((bone: AutoMovieHumanoidBone) =>
      angles({ seconds, posture, pose }, bone),
    ),
  };
}

/*
 * A limb's joints, from its root to its end.
 */
function joints(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): readonly AutoMovieHumanoidBone[] {
  const { chain } = body.chains[limb]!;
  return [chain.upper, chain.lower, chain.effector];
}

/*
 * A bone's angles in a solved pose, clinical degrees.
 */
function angles(
  { pose }: ISolved,
  bone: AutoMovieHumanoidBone,
): readonly [number, number, number] {
  const joint: IAutoMovieJointPose | undefined = pose.joints.find(
    (each: IAutoMovieJointPose): boolean => each.bone === bone,
  );
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}

/*
 * A limb's solutions split where its goal starts, ends or changes its carrier,
 * and where its branch changes.
 */
function stretches(
  samples: readonly (IHumanFitSample | undefined)[],
): readonly (readonly IHumanFitSample[])[] {
  const out: IHumanFitSample[][] = [];
  samples.forEach((sample: IHumanFitSample | undefined, i: number): void => {
    if (sample === undefined) return;
    const before: IHumanFitSample | undefined = samples[i - 1];
    if (
      before === undefined ||
      before.branch !== sample.branch ||
      before.turned !== sample.turned ||
      before.on !== sample.on
    )
      out.push([sample]);
    else out[out.length - 1]!.push(sample);
  });
  return out;
}
