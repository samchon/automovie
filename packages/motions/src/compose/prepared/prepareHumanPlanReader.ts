import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { motionHumanChannel } from "../internal/motionHumanChannel";
import type { TrajectoryLimbSwivelsReader } from "../internal/TrajectoryLimbSwivelsReader";
import { trajectoryLimbSwivelsSwivels } from "../internal/trajectoryLimbSwivelsSwivels";
import type { IHumanLegSeeds } from "./IHumanLegSeeds";
import type { IHumanPlan } from "./IHumanPlan";
import { prepareHumanLegSeeds } from "./prepareHumanLegSeeds";

/*
 * The reader of a planned motion. Its stages:
 *
 * 1. The plan: the leg chain (`prepareHumanLegSeeds`) and the arms' swivel
 *    trajectory (`trajectoryLimbSwivelsSwivels`), whose first knot places each
 *    arm as the entry displays it, so an arm whose goal carries on across a cut
 *    keeps the branch and swivel it was shown with. Over a window in which
 *    nothing a leg's fit reads moves, the legs' fit at its start.
 * 2. `(t)`: the plan's posture and the seeds there.
 *
 * An arm is placed at its seed in closed form. A leg is only continued from
 * its own, since its plant and its contact's re-aim are its own fit's. An arm
 * the trajectory holds no seed for is fitted on its goal alone.
 * Parameter context: The occurrence's context.
 * Parameter plan: The planned motion.
 * Returns: The posture and the seeds at a second, clamped to the plan.
 */
export function prepareHumanPlanReader(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanPlan,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  const body: IAutoMovieMotionHumanBody = context.body;
  const legs: (seconds: number) => IHumanLegSeeds = prepareHumanLegSeeds(
    body,
    plan,
  );
  const arms: TrajectoryLimbSwivelsReader = trajectoryLimbSwivelsSwivels({
    entry: entered(context),
    body,
    posture: plan.posture,
    limbs: ARMS,
    span: { start: 0, end: plan.duration },
    instants: plan.events.map(
      (event: IAutoMovieMotionEvent): number => event.share * plan.duration,
    ),
  });
  function still(seconds: number): boolean {
    return (
      plan.legsStill !== undefined &&
      seconds >= plan.legsStill[0] &&
      seconds <= plan.legsStill[1]
    );
  }
  function near(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear {
    const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
    const placed: Readonly<
      Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>
    > = arms(seconds);
    const continued: IHumanLegSeeds = still(seconds) ? {} : legs(seconds);
    for (const limb of ARMS) {
      const seed: IAutoMovieSwivelSeed | undefined = placed[limb];
      if (seed !== undefined)
        out[limb] = {
          ...seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
          prescribed: true,
        };
    }
    for (const limb of LEGS) {
      const seed: IAutoMovieSwivelSeed | undefined = continued[limb];
      if (seed !== undefined && posture.limbs[limb] !== undefined)
        out[limb] = {
          ...seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        };
    }
    return out;
  }
  const kept: IAutoMovieMotionHumanPreparedPosture.ILegs | undefined =
    plan.legsStill === undefined
      ? undefined
      : keep(
          body,
          plan.posture(plan.legsStill[0]),
          near(plan.posture(plan.legsStill[0]), plan.legsStill[0]),
        );
  return (at: number): IAutoMovieMotionHumanPreparedPosture.IRead => {
    const seconds: number = Math.min(plan.duration, Math.max(0, at));
    const posture: IAutoMovieMotionHumanPosture = plan.posture(seconds);
    return {
      posture,
      near: near(posture, seconds),
      ...(kept !== undefined &&
      still(seconds) &&
      posture.limbs.leftLeg !== undefined &&
      posture.limbs.rightLeg !== undefined
        ? { legs: kept }
        : {}),
    };
  };
}

/*
 * The arms, whose trajectory places them.
 */
const ARMS: readonly AutoMovieHumanLimb[] = ["leftArm", "rightArm"];

/*
 * The legs, which continue their chain.
 */
const LEGS: readonly (keyof IHumanLegSeeds)[] = ["leftLeg", "rightLeg"];

/*
 * Each arm's swivel and branch as the entry displays it.
 */
function entered(
  context: IAutoMovieMotionHumanActionContext,
): Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
  for (const limb of ARMS) {
    const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
      context.body,
      context.entry.pose,
      limb,
    );
    if (seed !== null) out[limb] = seed;
  }
  return out;
}

/*
 * The legs' fit of one posture; none where a leg has no goal there.
 */
function keep(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
): IAutoMovieMotionHumanPreparedPosture.ILegs | undefined {
  if (
    posture.limbs.leftLeg === undefined ||
    posture.limbs.rightLeg === undefined
  )
    return undefined;
  const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    resolveHumanPosture(body, posture, undefined, near);
  return {
    joints: fitted.pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose | undefined =>
        motionHumanChannel(joint.bone).endsWith("Leg") ? joint : undefined,
    ),
    seeds: {
      leftLeg: fitted.seeds.leftLeg ?? null,
      rightLeg: fitted.seeds.rightLeg ?? null,
    },
  };
}
