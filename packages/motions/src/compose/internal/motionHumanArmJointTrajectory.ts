import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { prepareHumanAdaptiveKnots } from "../../posture/internal/prepareHumanAdaptiveKnots";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { HUMAN_ARM_TRAJECTORY_STEP } from "./HUMAN_ARM_TRAJECTORY_STEP";
import { motionHumanArmJointCarry } from "./motionHumanArmJointCarry";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../../posture/internal/IPrepareHumanAdaptiveKnotsKnots";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";
import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";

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
 * Parameter stretches: The stretches the carry is read on, each its first and last
 * second, ascending and apart.
 * Parameter input: The carry's inputs at a second of a stretch.
 * Returns: The carried posture at a second, given that second's posture and
 * share.
 */
export function motionHumanArmJointTrajectory(
  body: IAutoMovieMotionHumanBody,
  stretches: readonly (readonly [number, number])[],
  input: (seconds: number) => IHumanArmJointTrajectoryInput,
): HumanArmJointTrajectoryReader {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const kept: readonly (readonly [number, number])[] = stretches.filter(
    ([a, b]: readonly [number, number]): boolean => b > a,
  );
  const sides: readonly AutoMovieHumanSide[] =
    kept.length === 0 ? [] : input(kept[0]![0]).sides;
  const trajectories: readonly IStretch[] = kept.map(
    ([from, to]: readonly [number, number]): IStretch => ({
      from,
      to,
      knots: prepareHumanAdaptiveKnots({
        from,
        to,
        evaluate: (seconds: number): readonly number[] =>
          angles(body, input(seconds), sides, resolution),
        tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
        maxKnots:
          Math.ceil((to - from) / HUMAN_ARM_TRAJECTORY_STEP) + 1,
      }),
    }),
  );
  return (
    seconds: number,
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture => {
    if (share >= 1 || trajectories.length === 0) return posture;
    // The stretch that holds the second, else the nearest one.
    const stretch: IStretch = trajectories.reduce(
      (best: IStretch, c: IStretch): IStretch =>
        distance(c, seconds) < distance(best, seconds) ? c : best,
    );
    const v: readonly number[] = stretch.knots.trajectory.position(
      Math.min(stretch.to, Math.max(stretch.from, seconds)),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    sides.forEach((side: AutoMovieHumanSide, s: number): void => {
      armBones(side).forEach((bone: AutoMovieHumanoidBone, j: number): void => {
        const k: number = 9 * s + 3 * j;
        joints[bone] = [v[k]!, v[k + 1]!, v[k + 2]!];
      });
      delete limbs[`${side}Arm`];
    });
    return { ...posture, joints, limbs };
  };
}

/*
 * One stretch's knots.
 */
interface IStretch {
  /*
   * The stretch's first second.
   */
  from: number;

  /*
   * Its last second.
   */
  to: number;

  /*
   * Its adaptive knots and their trajectory.
   */
  knots: IPrepareHumanAdaptiveKnotsKnots;
}

/*
 * How far a second lies outside a stretch; zero inside it.
 */
function distance(stretch: IStretch, seconds: number): number {
  return Math.max(0, stretch.from - seconds, seconds - stretch.to);
}

/*
 * An arm's three bones, shoulder to hand.
 */
function armBones(side: AutoMovieHumanSide): readonly AutoMovieHumanoidBone[] {
  return [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`];
}

/*
 * The carried arms' nine angles each at a second, side after side: held,
 * arrived or carried between; an arm the carry leaves keeps the posture's own.
 */
function angles(
  body: IAutoMovieMotionHumanBody,
  input: IHumanArmJointTrajectoryInput,
  sides: readonly AutoMovieHumanSide[],
  resolution: IAutoMoviePoseResolution.Getter,
): number[] {
  const share: number = Math.min(1, Math.max(0, input.share));
  const pose: IAutoMoviePose | undefined =
    share >= 1
      ? resolveHumanPosture(
          body,
          input.posture,
          undefined,
          undefined,
          resolution,
        ).pose
      : undefined;
  const carried: IAutoMovieMotionHumanPosture =
    share >= 1
      ? input.posture
      : motionHumanArmJointCarry(
          body,
          input.posture,
          input.held,
          share,
          input.planned,
          resolution,
        );
  return sides.flatMap((side: AutoMovieHumanSide): number[] => {
    if (pose !== undefined) {
      const arm: IAutoMovieMotionHumanArmAngles.IAngles =
        humanArmAnglesAngles(pose, side);
      return [...arm.upper, ...arm.lower, ...arm.hand];
    }
    const from: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
      input.held[side];
    return armBones(side).flatMap(
      (bone: AutoMovieHumanoidBone, j: number): number[] => [
        ...(carried.joints[bone] ??
          (from === undefined
            ? (input.posture.joints[bone] ?? [0, 0, 0])
            : [from.upper, from.lower, from.hand][j]!)),
      ],
    );
  });
}
