import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import type { IClimbStairsFeetFoot } from "./climbStairsFeet";
import type { IClimbStairsPrintsEntry } from "./climbStairsPrints";
import type { IClimbStairsRockerFoot } from "./climbStairsRocker";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { walkLegDorsal } from "../locomotion/walkLeg";
import type { IHumanFootOffsetBody } from "../../posture/internal/IHumanFootOffsetBody";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/humanFootPivot";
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
 * Parameter scope: The climb's prints, frames, loads and rockers.
 * Returns: Each foot's toe extension at a second, degrees.
 */
export function prepareClimbStairsToes(
  scope: IClimbStairsToesScope,
): Record<AutoMovieHumanSide, (t: number) => number[]> {
  const {
    duration,
    prints,
    frameAt,
    rightLoad,
    rockers,
    standing,
  }: IClimbStairsToesScope = scope;
  return {
    left: prepareTrajectory(duration, prints.left, (t: number): number => {
      const { feet, hips }: IClimbStairsToesFrame = frameAt(standing, t);
      return flexionOf(rockers.left, feet.left, hips.left, 1 - rightLoad(t));
    }),
    right: prepareTrajectory(duration, prints.right, (t: number): number => {
      const { feet, hips }: IClimbStairsToesFrame = frameAt(standing, t);
      return flexionOf(rockers.right, feet.right, hips.right, rightLoad(t));
    }),
  };
}

/*
 * A foot's toe extension over the climb, split at its own toe-offs and tread
 * contacts.
 */
function prepareTrajectory(
  duration: number,
  prints: readonly IClimbStairsPrintsEntry[],
  flexion: (t: number) => number,
): (t: number) => number[] {
  return prepareHumanSampledTrajectory({
    start: 0,
    end: duration,
    breaks: prints.flatMap(({ move }: IClimbStairsPrintsEntry): number[] =>
      move === undefined ? [] : [move.start, move.end],
    ),
    sample: (t: number): number[] => [flexion(t)],
    tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
    step: HUMAN_ARM_TRAJECTORY_STEP,
  });
}

/*
 * The toe extension a foot's rocker takes under its share of the weight.
 */
function flexionOf(
  rocker: IClimbStairsRockerFoot,
  foot: IClimbStairsFeetFoot,
  hip: IAutoMovieVector3,
  load: number,
): number {
  return (
    foot.print === undefined
      ? rocker.swinging(foot.placement)
      : rocker.prints[foot.print]!
  )(hip, walkLegDorsal(load)).flexion;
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
  feet: Record<AutoMovieHumanSide, IClimbStairsFeetFoot>;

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
   * Each foot's prints in order, with the step that brings it.
   */
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >;

  /*
   * The pelvis and feet at a second on a posture.
   */
  frameAt: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IClimbStairsToesFrame;

  /*
   * The right foot's share of the weight at a second.
   */
  rightLoad: (t: number) => number;

  /*
   * Each foot's stair rockers.
   */
  rockers: Record<AutoMovieHumanSide, IClimbStairsRockerFoot>;

  /*
   * The standing posture the climb writes over.
   */
  standing: IAutoMovieMotionHumanPosture;
}

/*
 * A scheduled foot with its heel risen about its ball by a toe extension, the
 * toes taking back the pitch the foot gave up (closed form).
 * Parameter body: The body's rest joints and sole sockets.
 * Parameter side: The foot.
 * Returns: The placement of a foot as scheduled and its toe extension, degrees.
 */
export function preparePlaceClimbStairsToes(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
): (
  scheduled: IAutoMovieMotionHumanFoot.IPlacement,
  flexion: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const ball: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (
    scheduled: IAutoMovieMotionHumanFoot.IPlacement,
    flexion: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (flexion === 0) return scheduled;
    const turned: IHumanFootHeadingPitch = humanFootHeadingPitch(
      scheduled.rotation,
    );
    return pivot(ball(scheduled), turned.heading, turned.pitch - flexion);
  };
}
