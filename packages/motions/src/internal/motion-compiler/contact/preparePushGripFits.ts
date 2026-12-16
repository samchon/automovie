import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import { same } from "../../arm-trajectory/clearance/human-arm-seed/same";
import type { GraspStance } from "../../body-kinematics/prepare-human-grasp-search/GraspStance";
import { sameInputsTransform } from "../../locomotion/stationary-seat-admission/sameInputsTransform";
import type { IPushGripFits } from "./IPushGripFits";
import type { IPushGripReading } from "./IPushGripReading";

/**
 * Pass private push-arm solves from placement to a later reading of the same action.
 *
 * The stance has already resolved world legs and the push has already read its
 * path. A slot only locates a possible match. Check the assembled support once,
 * then the actual strain goal, including the opening arm reference, on every
 * visit. Never inspect another limb's live constraints or skip material checks.
 */
export function preparePushGripFits(
  body: IAutoMovieMotionHumanBody,
  handover: IFixedHumanHandover | undefined,
): ((pose: IAutoMoviePose, fit: GraspStance) => GraspStance) | undefined {
  const fixed: IFixedHumanHandover["fixed"] = handover?.fixed;
  if (fixed === undefined) return undefined;
  const placing: boolean = handover?.placing === true;
  if (!placing && fixed.pushGrips === undefined) return undefined;
  const stances: IPushGripFits[] = (fixed.pushGrips ??= []);
  let index: number = 0;
  return (pose: IAutoMoviePose, fit: GraspStance): GraspStance => {
    const ordinal: number = index++;
    if (placing) {
      const current: IPushGripFits = { body, pose, arms: { left: [], right: [] } };
      stances[ordinal] = current;
      return bind(current);
    }
    const prior: IPushGripFits | undefined = stances[ordinal];
    if (prior === undefined || prior.body !== body || !matches(prior.pose, pose))
      return fit;
    return bind(prior);

    function bind(source: IPushGripFits): GraspStance {
      const next: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
      return (limbs: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
        const { leftArm, rightArm } = limbs;
        if (limbs.leftLeg !== undefined || limbs.rightLeg !== undefined ||
            (leftArm !== undefined && rightArm !== undefined))
          return fit(limbs);
        const goal: IAutoMovieHumanLimbGoal | undefined = leftArm ?? rightArm;
        if (goal === undefined) return fit(limbs);
        const side: AutoMovieHumanSide = leftArm === undefined ? "right" : "left";
        const row: IPushGripReading[] = source.arms[side];
        if (placing) {
          const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = fit(limbs);
          row.push({ goal, fitted });
          return fitted;
        }
        const earlier: IPushGripReading | undefined = row[next[side]++];
        return earlier !== undefined && same(earlier.goal, goal) ? earlier.fitted : fit(limbs);
      };
    }
  };

  // These are owned canonical joint records produced by assembly and leg fitting.
  function matches(a: IAutoMoviePose, b: IAutoMoviePose): boolean {
    if (a.skeleton !== b.skeleton || a.joints.length !== b.joints.length ||
        a.helpers !== undefined || b.helpers !== undefined ||
        !Object.is(a.compression, b.compression) ||
        (a.root === null || b.root === null ? a.root !== b.root : !sameInputsTransform(a.root, b.root)))
      return false;
    for (let i: number = 0; i < a.joints.length; ++i) {
      const first: IAutoMoviePose["joints"][number] = a.joints[i]!;
      const second: IAutoMoviePose["joints"][number] = b.joints[i]!;
      if (first.bone !== second.bone ||
          !Object.is(first.flexion, second.flexion) ||
          !Object.is(first.abduction, second.abduction) ||
          !Object.is(first.twist, second.twist))
        return false;
    }
    return true;
  }
}
