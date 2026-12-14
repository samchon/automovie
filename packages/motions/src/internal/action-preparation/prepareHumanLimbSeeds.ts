import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResult,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { TrajectoryLimbSwivelsReader } from "../limb-swivel/TrajectoryLimbSwivelsReader";
import { trajectoryLimbSwivelsSwivels } from "../limb-swivel/trajectoryLimbSwivelsSwivels";
import type { IHumanFitted } from "./IHumanFitted";
import type { IHumanLegSeeds } from "./IHumanLegSeeds";
import type { IHumanPostureGrid } from "./IHumanPostureGrid";
import { humanLegSeedTimes } from "./humanLegSeedTimes";
import { prepareHumanLegSeeds } from "./prepareHumanLegSeeds";

/**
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
export function prepareHumanLimbSeeds(
  act: IHumanFitted,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedFits, IAutoMovieMotionError, null> {
  // The act's posture is sampled once on the leg seed grid; the arm swivels
  // read the same samples at every knot second they share with it.
  const times: readonly number[] = humanLegSeedTimes(act.end);
  const postures: IAutoMovieMotionHumanPosture[] = times.map(
    (time: number): IAutoMovieMotionHumanPosture => act.posture(time),
  );
  const grid: IHumanPostureGrid = { times, postures };
  let hasLeftLeg: boolean = false;
  let hasRightLeg: boolean = false;
  let hasLeftArm: boolean = false;
  let hasRightArm: boolean = false;
  for (let i: number = 0; i < postures.length; ++i) {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = postures[i]!.limbs;
    if (limbs.leftLeg !== undefined) hasLeftLeg = true;
    if (limbs.rightLeg !== undefined) hasRightLeg = true;
    if (limbs.leftArm !== undefined) hasLeftArm = true;
    if (limbs.rightArm !== undefined) hasRightArm = true;
    if (hasLeftLeg && hasRightLeg && hasLeftArm && hasRightArm) break;
  }
  let extraEventPostures: Map<number, IAutoMovieMotionHumanPosture> | undefined;
  if (
    act.share !== false &&
    (!hasLeftLeg || !hasRightLeg || !hasLeftArm || !hasRightArm)
  ) {
    const seen: Set<number> = new Set(times);
    for (let i: number = 0; i < act.events.length; ++i) {
      const eventTime: number = act.events[i]!.time;
      if (eventTime < 0 || eventTime > act.end || seen.has(eventTime)) continue;
      seen.add(eventTime);
      const sampled: IAutoMovieMotionHumanPosture = act.posture(eventTime);
      extraEventPostures ??= new Map();
      extraEventPostures.set(eventTime, sampled);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = sampled.limbs;
      if (limbs.leftLeg !== undefined) hasLeftLeg = true;
      if (limbs.rightLeg !== undefined) hasRightLeg = true;
      if (limbs.leftArm !== undefined) hasLeftArm = true;
      if (limbs.rightArm !== undefined) hasRightArm = true;
      if (hasLeftLeg && hasRightLeg && hasLeftArm && hasRightArm) break;
    }
  }
  const { legsStill: still, end }: IHumanFitted = act;
  if (
    act.share !== false &&
    !hasLeftLeg &&
    !hasRightLeg &&
    !hasLeftArm &&
    !hasRightArm &&
    still === undefined
  )
    return { success: true, value: EMPTY_FITS };
  const legsFullyStill: boolean =
    still !== undefined && still.start <= 0 && still.end >= end;
  const legs: (t: number) => IHumanLegSeeds =
    (!hasLeftLeg && !hasRightLeg) || legsFullyStill
      ? emptyLegs
      : prepareHumanLegSeeds(act.body, act, grid);
  const activeArms: AutoMovieHumanLimb[] = [];
  if (hasLeftArm) activeArms.push("leftArm");
  if (hasRightArm) activeArms.push("rightArm");
  let arms: TrajectoryLimbSwivelsReader = emptyArms;
  let solvedWarnings: readonly IAutoMovieMotionError[] | undefined;
  if (activeArms.length !== 0 || act.share === false) {
    const solvedLimbs: readonly AutoMovieHumanLimb[] =
      activeArms.length !== 0 ? activeArms : ["leftArm", "rightArm"];
    const readPosture: IHumanFitted["posture"] =
      extraEventPostures === undefined
        ? act.posture
        : (t: number): IAutoMovieMotionHumanPosture =>
            extraEventPostures.get(t) ?? act.posture(t);
    const solved: ReturnType<typeof trajectoryLimbSwivelsSwivels> =
      trajectoryLimbSwivelsSwivels({
        entry: entered(act, solvedLimbs),
        body: act.body,
        posture: readPosture,
        ...(act.share === false ? {} : { grid }),
        ...(legs === emptyLegs ? {} : { legSeeds: legs }),
        limbs: solvedLimbs,
        span: { start: 0, end },
        instants: act.events.map(
          (event: IAutoMovieMotionEvent): number => event.time,
        ),
      });
    extraEventPostures?.clear();
    if (!solved.success) return solved;
    arms = solved.value;
    solvedWarnings = solved.warnings;
  } else {
    extraEventPostures?.clear();
  }
  function near(
    requested: number,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear {
    const t: number = Math.min(end, Math.max(0, requested));
    const { leftArm, rightArm }: ReturnType<TrajectoryLimbSwivelsReader> =
      arms(t);
    const { leftLeg, rightLeg }: IHumanLegSeeds =
      still !== undefined && still.start <= t && t < still.end ? {} : legs(t);
    return {
      ...(leftArm === undefined ? {} : { leftArm: prescribed(leftArm) }),
      ...(rightArm === undefined ? {} : { rightArm: prescribed(rightArm) }),
      ...(leftLeg === undefined ? {} : { leftLeg: continued(leftLeg) }),
      ...(rightLeg === undefined ? {} : { rightLeg: continued(rightLeg) }),
    };
  }
  const kept: IAutoMovieMotionHumanPreparedFits.ILegs | undefined =
    still === undefined ? undefined : keep(act, still, near(still.start));
  return {
    success: true,
    value: { near, ...(kept === undefined ? {} : { legs: kept }) },
    ...(solvedWarnings === undefined ? {} : { warnings: solvedWarnings }),
  };
}

const EMPTY_LEGS: IHumanLegSeeds = {};
const EMPTY_ARMS: ReturnType<TrajectoryLimbSwivelsReader> = {};
const EMPTY_NEAR: IAutoMovieMotionHumanResolveHumanPosture.INear = Object.freeze(
  {},
);
const EMPTY_FITS: IAutoMovieMotionHumanPreparedFits = Object.freeze({
  near: (): IAutoMovieMotionHumanResolveHumanPosture.INear => EMPTY_NEAR,
});

function emptyLegs(): IHumanLegSeeds {
  return EMPTY_LEGS;
}

function emptyArms(): ReturnType<TrajectoryLimbSwivelsReader> {
  return EMPTY_ARMS;
}

/**
 * A prepared arm seed placed in closed form first, falling back to bounded
 * continuation in `prepareSolveChainFit` only if clamped, blocked or short.
 */
function prescribed(seed: IAutoMovieSwivelSeed): IAutoMovieSwivelNear {
  return {
    ...seed,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
    prescribed: true,
  };
}

/** A prepared leg seed continued from its own fit without prescribing it. */
function continued(seed: IAutoMovieSwivelSeed): IAutoMovieSwivelNear {
  return {
    ...seed,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
  };
}

/**
 * Each active arm's swivel and branch as the entry displays it.
 */
function entered(
  { body, entry }: IHumanFitted,
  limbs: readonly AutoMovieHumanLimb[],
): Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> {
  const result: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
  for (const limb of limbs) {
    const seed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(
      body,
      limb,
    )(entry);
    if (seed !== null) result[limb] = seed;
  }
  return result;
}

/**
 * The legs' fit at a window's start; none where a leg has no goal there.
 */
function keep(
  act: IHumanFitted,
  { start, end }: { start: number; end: number },
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
): IAutoMovieMotionHumanPreparedFits.ILegs | undefined {
  const posture: IAutoMovieMotionHumanPosture = act.posture(start);
  if (
    posture.limbs.leftLeg === undefined ||
    posture.limbs.rightLeg === undefined
  )
    return undefined;
  const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    prepareResolveHumanPosture(act.body)(posture, { near });
  // A limb fit appends its solved records. Replay reads them in body order.
  const byBone: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of fitted.pose.joints)
    if (motionHumanChannel(joint.bone).endsWith("Leg"))
      byBone[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  return {
    start,
    end,
    joints: act.body.skeleton.bones.map(
      ({ bone }): IAutoMovieJointPose | undefined =>
        byBone[AutoMovieEngineBoneIndex[bone]],
    ),
    seeds: {
      leftLeg: fitted.seeds.leftLeg ?? null,
      rightLeg: fitted.seeds.rightLeg ?? null,
    },
  };
}
