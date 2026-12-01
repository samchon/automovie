import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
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
import type { IHumanFitted } from "./IHumanFitted";
import { prepareHumanLegSeeds } from "./prepareHumanLegSeeds";

/*
 * What a placed act's limb goals are closed from, solved once: the leg chain
 * (`prepareHumanLegSeeds`), the arms' swivel trajectory
 * (`trajectoryLimbSwivelsSwivels`), whose first knot places each arm as the
 * entry displays it, so an arm whose goal carries on across a cut keeps the
 * branch and swivel it was shown with, and, over a window in which nothing a
 * leg's fit reads moves, the legs' fit at its start.
 *
 * An arm is placed at its seed in closed form. A leg is only continued from
 * its own, since its plant and its contact's re-aim are its own fit's. An arm
 * the trajectory holds no seed for is fitted on its goal alone.
 * Parameter act: The composed act with its goals open.
 * Returns: The seeds at a second, clamped to the act.
 */
export function prepareHumanFits(
  act: IHumanFitted,
): IAutoMovieMotionHumanPreparedFits {
  const legs: (seconds: number) => IHumanLegSeeds = prepareHumanLegSeeds(
    act.body,
    act,
  );
  const arms: TrajectoryLimbSwivelsReader = trajectoryLimbSwivelsSwivels({
    entry: entered(act),
    body: act.body,
    posture: act.posture,
    limbs: ARMS,
    span: { start: 0, end: act.duration },
    instants: act.events.map(
      (event: IAutoMovieMotionEvent): number => event.share * act.duration,
    ),
  });
  function near(
    at: number,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear {
    const seconds: number = Math.min(act.duration, Math.max(0, at));
    const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
    const placed: Readonly<
      Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>
    > = arms(seconds);
    const still: boolean =
      act.legsStill !== undefined &&
      seconds >= act.legsStill[0] &&
      seconds <= act.legsStill[1];
    const continued: IHumanLegSeeds = still ? {} : legs(seconds);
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
      if (seed !== undefined)
        out[limb] = {
          ...seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        };
    }
    return out;
  }
  const kept: IAutoMovieMotionHumanPreparedFits.ILegs | undefined =
    act.legsStill === undefined
      ? undefined
      : keep(act, act.legsStill, near(act.legsStill[0]));
  return { near, ...(kept === undefined ? {} : { legs: kept }) };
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
  act: IHumanFitted,
): Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
  for (const limb of ARMS) {
    const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
      act.body,
      act.entry,
      limb,
    );
    if (seed !== null) out[limb] = seed;
  }
  return out;
}

/*
 * The legs' fit at a window's start; none where a leg has no goal there.
 */
function keep(
  act: IHumanFitted,
  [from, to]: readonly [number, number],
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
): IAutoMovieMotionHumanPreparedFits.ILegs | undefined {
  const posture: IAutoMovieMotionHumanPosture = act.posture(from);
  if (
    posture.limbs.leftLeg === undefined ||
    posture.limbs.rightLeg === undefined
  )
    return undefined;
  const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    resolveHumanPosture(act.body, posture, undefined, near);
  return {
    from,
    to,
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
