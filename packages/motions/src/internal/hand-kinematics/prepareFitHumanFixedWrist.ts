import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import type { IHumanLimbTrials } from "../limb-chain-placement/IHumanLimbTrials";
import { prepareHumanLimbGoalWorld } from "../limb-chain-placement/prepareHumanLimbGoalWorld";
import type { IFixedWrist } from "./IFixedWrist";

/**
 * Fit a fixed contact's wrist at its placed frame. The offset point and the
 * wrist attitude are both held, so the point-only contact re-aim cannot serve
 * this goal. Read the result from FK: an available two-bone correction, like
 * the clamped correction of ozz IKTwoBoneJob (744eb9d9), does not by itself
 * report a reached target.
 */
export function prepareFitHumanFixedWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
    "key",
  ),
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  filmTime?: number,
) => IAutoMovieResult<IFixedWrist, IAutoMovieMotionError, null> {
  const limb = `${side}Arm` as const;
  const world: ReturnType<typeof prepareHumanLimbGoalWorld> = prepareHumanLimbGoalWorld(
    body,
    limb,
  );
  const hand = `${side}Hand` as const;
  const bone: number = AutoMovieCoreBoneIndex[hand];
  let readSeed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined;
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    hand,
  ]);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    filmTime?: number,
  ): IAutoMovieResult<IFixedWrist, IAutoMovieMotionError, null> => {
    const { contact: _pointOnly, ...wristGoal }: IAutoMovieHumanLimbGoal = world(
      pose,
      goal,
    );
    const trials: IHumanLimbTrials = {};
    const result: ReturnType<typeof fit> = fit(
      pose,
      wristGoal,
      placed,
      undefined,
      undefined,
      filmTime,
      trials,
    );
    if (!result.success) return result;
    function measure(fitted: IAutoMovieSeededChainFit): IFixedWrist {
      const wrist: IAutoMovieResolvedBone = read(fitted.pose)[bone]!;
      const miss: number = AutoMovieCoreVector3.distance(
        wristGoal.point,
        wrist.worldPosition,
      );
      const degrees: number = wristGoal.rotation === undefined
        ? Infinity
        : AutoMovieCoreQuaternion.angle(wristGoal.rotation, wrist.worldRotation) * 180 / Math.PI;
      return {
        fitted, miss, degrees,
        held: fitted.seed !== null &&
          (fitted.value?.overshoot ?? 0) === 0 &&
          miss <= AutoMovieCoreFilmTolerance.REFINEMENT &&
          degrees <= AutoMovieCoreRomTolerance,
      };
    }
    const original: IFixedWrist = measure(result.value);
    // Reserve local correction for misses within one swivel sweep cell.
    // A remote orientation still needs body recourse or another grasp.
    const step: number = AutoMovieCoreHingedArmSwivel.STEP;
    if (original.held || wristGoal.rotation === undefined ||
        original.degrees > step ||
        original.miss > AutoMovieCoreFilmTolerance.REFINEMENT ||
        wristGoal.elbow === "placed" || wristGoal.seed !== undefined ||
        wristGoal.bendPlaced || wristGoal.reference !== undefined ||
        wristGoal.family !== undefined)
      return { ...result, value: original };

    // A clamped forearm twist can leave the wrist just outside its box.
    // Continue the adjacent swivel brackets on this bend branch (Tolani,
    // Goswami and Badler 2000, section 3.2.4). Recompute pronation from
    // the requested turn instead of anchoring it to the rejected twist.
    let seed: IAutoMovieSwivelSeed | null = result.value.seed;
    if (seed === null && result.value.unseeded === "alternative") {
      readSeed ??= prepareReadHumanLimbSeed(body, limb);
      seed = readSeed(result.value.pose);
    }
    if (seed !== null) {
      for (const offset of [0, -step, step]) {
        const trial: ReturnType<typeof fit> = fit(
          pose,
          wristGoal,
          placed,
          undefined,
          {
            branch: seed.branch,
            swivel: seed.swivel + offset,
            tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          },
          filmTime,
          trials,
        );
        if (!trial.success || trial.value.seed?.branch !== seed.branch ||
            trial.value.seed.vanished || trial.value.seed.unreached) continue;
        const checked: IFixedWrist = measure(trial.value);
        if (checked.held) return { ...trial, value: checked };
      }
    }
    // Only a free elbow can take a different admissible arc. Ask the
    // existing strain solver for the legal pose with least turn error.
    if (wristGoal.elbow === undefined) {
      const ranked: ReturnType<typeof fit> = fit(
        pose,
        { ...wristGoal, elbow: "strain" },
        placed,
        undefined,
        undefined,
        filmTime,
        trials,
      );
      if (ranked.success) {
        const checked: IFixedWrist = measure(ranked.value);
        if (checked.held) return { ...ranked, value: checked };
      }
    }
    return { ...result, value: original };
  };
}
