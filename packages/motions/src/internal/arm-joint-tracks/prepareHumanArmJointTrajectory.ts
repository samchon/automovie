import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPrepareHumanAdaptiveKnotsKnots } from "../../internal/posture-curves/IPrepareHumanAdaptiveKnotsKnots";
import { prepareHumanAdaptiveKnots } from "../../internal/posture-curves/prepareHumanAdaptiveKnots";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmJointCarry } from "../arm-trajectory/prepareHumanArmJointCarry";
import { writeHumanArms } from "../arm-targeting/writeHumanArms";

/*
 * The knot trajectory of a joint-space carry (`motionHumanArmJointCarry`):
 * over each stretch the display reads it on, the carry solved once, when the
 * action is prepared, at knots placed adaptively by AutoKnots (Vitenti et al.
 * 2024, arXiv:2412.13423; `prepareHumanAdaptiveKnots`) and the carried arms'
 * nine joint angles each joined through them by the shared minimum-jerk trajectory
 * (Flash and Hogan 1985), so no read solves the arm's goal or its clearing
 * trajectory. A knot is accepted to the solver's own angular resolution
 * (`AutoMovieEngineRomTolerance`, degrees, the paper's criteria in absolute form), and no
 * stretch is knotted finer than the frame grid the display reads
 * (`HUMAN_ARM_TRAJECTORY_STEP`).
 *
 * A knot's arm is the held angles where the carry has not left them (share 0),
 * the goal's own solution where it has arrived (share 1), and the carry's
 * blended, cleared arm between. A second whose share is 1 returns its posture
 * as it is, the goal for the display to fit; any other second writes the
 * trajectory's angles over the posture it is given and drops the carried arms'
 * goals.
 * Parameter body: The body.
 * Parameter stretches: The stretches the carry is read on, ascending and apart.
 * Parameter input: The carry's inputs at a second of a stretch.
 * Returns: The carried posture at a second, given that second's posture and
 * weight.
 */
export function prepareHumanArmJointTrajectory(
  body: IAutoMovieMotionHumanBody,
  stretches: readonly IHumanArmJointTrajectoryStretch[],
  input: (t: number) => IHumanArmJointTrajectoryInput,
): HumanArmJointTrajectoryReader {
  const kept: readonly IHumanArmJointTrajectoryStretch[] = stretches.filter(
    ({ start, end }: IHumanArmJointTrajectoryStretch): boolean => end > start,
  );
  if (kept.length === 0)
    return (
      _t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => posture;
  const sides: readonly AutoMovieHumanSide[] = input(kept[0]!.start).sides;
  const angles: (input: IHumanArmJointTrajectoryInput) => number[] =
    prepareAngles(body, sides);
  const trajectories: readonly IStretch[] = kept.map(
    ({ start, end }: IHumanArmJointTrajectoryStretch): IStretch => ({
      start,
      end,
      knots: prepareHumanAdaptiveKnots({
        start,
        end,
        evaluate: (t: number): readonly number[] => angles(input(t)),
        tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
        maxKnots: Math.ceil((end - start) / HUMAN_ARM_TRAJECTORY_STEP) + 1,
      }),
    }),
  );
  const last: number = trajectories.length - 1;
  const unended: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      trajectories.length,
      (k: number): number => trajectories[k]!.end,
    );
  const left: number = sides.indexOf("left");
  const right: number = sides.indexOf("right");
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture => {
    if (weight >= 1) return posture;
    // The stretch that holds the second, else the nearest one.
    const next: number = Math.min(last, unended(t));
    const stretch: IStretch =
      next > 0 &&
      t < trajectories[next]!.start &&
      t - trajectories[next - 1]!.end <= trajectories[next]!.start - t
        ? trajectories[next - 1]!
        : trajectories[next]!;
    const v: readonly number[] = stretch.knots.trajectory.position(
      Math.min(stretch.end, Math.max(stretch.start, t)),
    );
    return writeHumanArms(
      posture,
      left < 0 ? undefined : armAt(v, 9 * left),
      right < 0 ? undefined : armAt(v, 9 * right),
    );
  };
}

/*
 * A stretch a carry is read on, seconds.
 */
interface IHumanArmJointTrajectoryStretch {
  /*
   * The stretch's first second.
   */
  start: number;

  /*
   * Its last second.
   */
  end: number;
}

/*
 * One stretch's knots.
 */
interface IStretch extends IHumanArmJointTrajectoryStretch {
  /*
   * Its adaptive knots and their trajectory.
   */
  knots: IPrepareHumanAdaptiveKnotsKnots;
}

/*
 * An arm's three joints among the trajectory's values.
 */
function armAt(
  v: readonly number[],
  k: number,
): IAutoMovieMotionHumanArmClearance.IArm {
  return {
    upper: [v[k]!, v[k + 1]!, v[k + 2]!],
    lower: [v[k + 3]!, v[k + 4]!, v[k + 5]!],
    hand: [v[k + 6]!, v[k + 7]!, v[k + 8]!],
  };
}

/*
 * The carried arms' nine angles each at a second, side after side: held,
 * arrived or carried between; an arm the carry leaves keeps the posture's own.
 */
function prepareAngles(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): (input: IHumanArmJointTrajectoryInput) => number[] {
  const carry: ReturnType<typeof prepareHumanArmJointCarry> =
    prepareHumanArmJointCarry(body);
  const arms: readonly IArm[] = sides.map(prepareArm);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (input: IHumanArmJointTrajectoryInput): number[] => {
    const weight: number = Math.min(1, Math.max(0, input.weight));
    if (weight >= 1) {
      const pose: IAutoMoviePose = resolve(input.posture).pose;
      return arms.flatMap(({ angles }: IArm): number[] => {
        const arm: IAutoMovieMotionHumanArmAngles.IAngles = angles(pose);
        return [...arm.upper, ...arm.lower, ...arm.hand];
      });
    }
    const carried: IAutoMovieMotionHumanPosture = carry(
      input.posture,
      input.held,
      weight,
      input.planned,
    );
    return arms.flatMap(({ joints }: IArm): number[] =>
      joints(carried.joints, input),
    );
  };
}

/*
 * One carried arm's readers.
 */
interface IArm {
  /*
   * Its angles in a pose.
   */
  angles: ReturnType<typeof prepareHumanArmAnglesAngles>;

  /*
   * Its nine angles in a carried posture's joints, else the angles it is held
   * at, else the posture's own.
   */
  joints: (
    joints: IAutoMovieMotionHumanPosture["joints"],
    input: IHumanArmJointTrajectoryInput,
  ) => number[];
}

/*
 * A carried arm's readers.
 */
function prepareArm(side: AutoMovieHumanSide): IArm {
  const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  return side === "left"
    ? {
        angles,
        joints: (
          joints: IAutoMovieMotionHumanPosture["joints"],
          { held, posture }: IHumanArmJointTrajectoryInput,
        ): number[] => [
          ...(joints.leftUpperArm ??
            held.left?.upper ??
            posture.joints.leftUpperArm ??
            ZERO),
          ...(joints.leftLowerArm ??
            held.left?.lower ??
            posture.joints.leftLowerArm ??
            ZERO),
          ...(joints.leftHand ??
            held.left?.hand ??
            posture.joints.leftHand ??
            ZERO),
        ],
      }
    : {
        angles,
        joints: (
          joints: IAutoMovieMotionHumanPosture["joints"],
          { held, posture }: IHumanArmJointTrajectoryInput,
        ): number[] => [
          ...(joints.rightUpperArm ??
            held.right?.upper ??
            posture.joints.rightUpperArm ??
            ZERO),
          ...(joints.rightLowerArm ??
            held.right?.lower ??
            posture.joints.rightLowerArm ??
            ZERO),
          ...(joints.rightHand ??
            held.right?.hand ??
            posture.joints.rightHand ??
            ZERO),
        ],
      };
}

/*
 * The angles of a joint nothing states.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];
