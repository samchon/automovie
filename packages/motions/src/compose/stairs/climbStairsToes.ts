import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import type { climbStairsRocker } from "./climbStairsRocker";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { walkLegDorsal } from "../locomotion/walkLeg";
import type { IHumanFootOffsetBody } from "../../posture/internal/IHumanFootOffsetBody";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * A stair climb's toe extension at each second: as the other foot takes the
 * weight, the heel can rise around its fixed forefoot before toe-off, and the
 * same rocker (`climbStairsRocker`) follows the swing and settles as the newly
 * landed foot accepts weight. The rocker's heel-rise search runs only here, on
 * the standing posture the climb writes over, at knots AutoKnots places
 * (Vitenti et al. 2024, arXiv:2412.13423) to the rocker's angular resolution
 * (`AutoMovieEngineRomTolerance`); each foot's extension is read between them from a trajectory
 * split at its own toe-offs and tread contacts (`prepareHumanSampledTrajectory`),
 * so a read searches nothing.
 * Parameter scope: The climb's clock, steps, frames, load and rocker.
 * Returns: Each foot's toe extension at a second, degrees.
 */
export function climbStairsToes(
  scope: IClimbStairsToesScope,
): Record<AutoMovieHumanSide, (seconds: number) => number[]> {
  const {
    duration,
    clock,
    steps,
    frameAt,
    rightLoad,
    rock,
    standing,
  }: IClimbStairsToesScope = scope;

  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  function flexion(side: AutoMovieHumanSide, s: number): number {
    const at: IClimbStairsToesFrame = frameAt(standing, s, read);
    const load: number = rightLoad(s);
    return rock(
      side,
      at.feet[side].placement,
      at.hips[side],
      walkLegDorsal(side === "right" ? load : 1 - load),
    ).flexion;
  }
  function trajectory(side: AutoMovieHumanSide): (s: number) => number[] {
    return prepareHumanSampledTrajectory({
      from: 0,
      to: duration,
      breaks: steps.flatMap(
        (step: { side: AutoMovieHumanSide }, j: number): number[] =>
          step.side === side
            ? [clock.at(`toeOff${j + 1}`), clock.at(`treadContact${j + 1}`)]
            : [],
      ),
      sample: (s: number): number[] => [flexion(side, s)],
      tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
      step: HUMAN_ARM_TRAJECTORY_STEP,
    });
  }
  return { left: trajectory("left"), right: trajectory("right") };
}

/*
 * The climb's frame, its scope and the toes' closed-form placement.
 */

/*
 * The climb's pelvis and feet at a second.
 */
export interface IClimbStairsToesFrame {
  /*
   * The leaned posture over the root path.
   */
  placed: IAutoMovieMotionHumanPosture;

  /*
   * Each foot as its stance or swing has it.
   */
  feet: Record<AutoMovieHumanSide, IClimbStairsToesFrameFeetEntry>;

  /*
   * The root as high as both legs reach.
   */
  root: IAutoMovieVector3;

  /*
   * The hip joints under it, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}

/*
 * What the toes' trajectory reads of the climb.
 */
export interface IClimbStairsToesScope {
  /*
   * The climb's length, seconds.
   */
  duration: number;

  /*
   * Its clock, with each step's toe-off and tread contact.
   */
  clock: IAutoMovieMotionClock;

  /*
   * The steps in order, by the foot that takes each.
   */
  steps: readonly IClimbStairsToesScopeStep[];

  /*
   * The pelvis and feet at a second on a posture.
   */
  frameAt: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    read: IAutoMoviePoseResolution.Getter,
  ) => IClimbStairsToesFrame;

  /*
   * The right foot's share of the weight at a second.
   */
  rightLoad: (seconds: number) => number;

  /*
   * The stair rocker.
   */
  rock: ReturnType<typeof climbStairsRocker>;

  /*
   * The standing posture the climb writes over.
   */
  standing: IAutoMovieMotionHumanPosture;
}

/** The `feet` of `IFrame`. */
export interface IClimbStairsToesFrameFeetEntry {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  planted: boolean;
}

/** One element of `steps` of `IScope`. */
export interface IClimbStairsToesScopeStep {
  side: AutoMovieHumanSide;
}

/*
 * A scheduled foot with its heel risen about its ball by a toe extension, the
 * toes taking back the pitch the foot gave up (closed form).
 * Parameter body: The body's rest joints and sole sockets.
 * Parameter side: The foot.
 * Parameter scheduled: The foot as scheduled.
 * Parameter flexion: The toe extension, degrees.
 * Returns: The placement.
 */
export function placeClimbStairsToes(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  scheduled: IAutoMovieMotionHumanFoot.IPlacement,
  flexion: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  if (flexion === 0) return scheduled;
  const turned: IHumanFootHeadingPitch =
    humanFootHeadingPitch(scheduled.rotation);
  return humanFootPivot(
    body,
    side,
    { type: "socket", socket: "mtp" },
    prepareHumanFootPoint(body, side, "mtp")(scheduled),
    turned.heading,
    turned.pitch - flexion,
  );
}
